using GraduacionWeb.API.Data;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authorization;
using System.Threading.RateLimiting;
using Microsoft.OpenApi;
using System.Security.Claims;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Introduce el token JWT."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] = []
        });
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Configuración de Identity
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Lockout.AllowedForNewUsers = true;
    options.User.RequireUniqueEmail = true;
    options.Password.RequiredLength = 8;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
})
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Configuración de JWT
var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

if (string.IsNullOrWhiteSpace(jwtKey) ||
    Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "Falta la configuración 'Jwt:Key' o tiene menos de 32 caracteres. " +
        "Configúrala con: dotnet user-secrets set \"Jwt:Key\" \"<clave larga y aleatoria>\"");
}

if (string.IsNullOrWhiteSpace(jwtIssuer))
{
    throw new InvalidOperationException(
        "Falta la configuración 'Jwt:Issuer'. " +
        "Configúrala con: dotnet user-secrets set \"Jwt:Issuer\" \"<valor>\"");
}

if (string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException(
        "Falta la configuración 'Jwt:Audience'. " +
        "Configúrala con: dotnet user-secrets set \"Jwt:Audience\" \"<valor>\"");
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,

        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)
        )
    };

    // Un token deja de servir si la cuenta se eliminó o si su contraseña cambió
    // después de crearlo. Así, restablecer una contraseña cierra las otras sesiones.
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async contexto =>
        {
            var cuentas = contexto.HttpContext.RequestServices
                .GetRequiredService<UserManager<ApplicationUser>>();

            var id = contexto.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var sello = contexto.Principal?.FindFirstValue("sello");
            var cuenta = id == null ? null : await cuentas.FindByIdAsync(id);

            if (cuenta == null || (sello != null && sello != cuenta.SecurityStamp))
            {
                contexto.Fail("La sesión ya no es válida.");
            }
        }
    };
});

builder.Services.AddAuthorization(options =>
{
    // Tener sesión no basta: hace falta un rango. Una cuenta que nadie ha aprobado no
    // tiene ninguno, así que no ve nada aunque llegara a conseguir un token.
    var conRango = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .RequireRole("ADMIN", "COMITE", "GRADUADO")
        .Build();

    options.DefaultPolicy = conRango;
    options.FallbackPolicy = conRango;
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("auth", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            // En Render la conexión llega de un intermediario: la dirección real de la
            // persona viene en este encabezado. Sin él, todos compartirían el límite.
            httpContext.Request.Headers["CF-Connecting-IP"].FirstOrDefault()
                ?? httpContext.Connection.RemoteIpAddress?.ToString()
                ?? "desconocida",
            _ => new FixedWindowRateLimiterOptions
            {
                // Alto a propósito: en el wifi de la escuela muchos salen con la misma
                // dirección. Además, cada cuenta se bloquea sola tras 5 fallos.
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

var origenesPermitidos = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(origenesPermitidos)
              .AllowAnyHeader()
              .AllowAnyMethod());
});


// Si algo falla por dentro, se responde un error 500 sin detalles internos
builder.Services.AddProblemDetails();

var app = builder.Build();

app.UseExceptionHandler();

using (var scope = app.Services.CreateScope())
{
    var serviceProvider = scope.ServiceProvider;

    var roleManager = serviceProvider
        .GetRequiredService<RoleManager<IdentityRole>>();

    var userManager = serviceProvider
        .GetRequiredService<UserManager<ApplicationUser>>();

    // Crear roles
    string[] roles = { "ADMIN", "COMITE", "GRADUADO" };

    foreach (var role in roles)
    {
        if (!await roleManager.RoleExistsAsync(role))
        {
            await roleManager.CreateAsync(new IdentityRole(role));
        }
    }

    // Obtener datos del administrador desde User Secrets
    var adminEmail = builder.Configuration["AdminSeed:Email"];
    var adminPassword = builder.Configuration["AdminSeed:Password"];

    if (!string.IsNullOrEmpty(adminEmail) &&
        !string.IsNullOrEmpty(adminPassword))
    {
        var admin = await userManager.FindByEmailAsync(adminEmail);

        // Crear ADMIN solamente si todavía no existe
        if (admin == null)
        {
            admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                Nombre = "Administrador"
            };

            var resultado = await userManager.CreateAsync(
                admin,
                adminPassword
            );

            if (resultado.Succeeded)
            {
                await userManager.AddToRoleAsync(admin, "ADMIN");
            }
            else
            {
                app.Logger.LogError(
                    "No se pudo crear el administrador: {Errores}",
                    string.Join("; ", resultado.Errors.Select(e => e.Description)));
            }
        }
    }
}


if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("Frontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();