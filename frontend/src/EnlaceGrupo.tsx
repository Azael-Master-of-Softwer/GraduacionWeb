import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import { enlaceDeGrupo, mandar, mensajeDeGrupo, puedeCompartir } from './exportar'
import { Carga, Seccion } from './ui'
import { refrescarDatos, useDato } from './useDato'

async function cambiar(metodo: 'POST' | 'DELETE', listo: string) {
  try {
    await enviar(metodo, '/api/Solicitudes/enlace')
    avisar(listo)
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

// Un solo enlace para el chat de la generación
export default function EnlaceGrupo() {
  const enlace = useDato<{ clave: string | null }>('/api/Solicitudes/enlace')

  async function nuevo() {
    const seguro = await confirmar({
      titulo: 'Crear otro enlace',
      texto:
        'El enlace actual deja de servir y tendrás que mandar el nuevo. Las cuentas y solicitudes que ya existen no cambian.',
      accion: 'Crear otro',
    })
    if (seguro) await cambiar('POST', 'Enlace nuevo creado. El anterior ya no sirve.')
  }

  async function cerrar() {
    const seguro = await confirmar({
      titulo: 'Cerrar el registro',
      texto:
        'Nadie más podrá crear cuenta con el enlace del grupo. Puedes abrirlo otra vez cuando quieras.',
      accion: 'Cerrar registro',
      peligro: true,
    })
    if (seguro) await cambiar('DELETE', 'Registro cerrado.')
  }

  return (
    <Seccion titulo="Enlace para el grupo">
      <Carga fuente={enlace} lineas={2}>
        {({ clave }) =>
          clave ? (
            <>
              <p className="suave">
                Mándalo al chat de la generación. Cada quien crea su cuenta y aquí mismo te aparece
                para aprobarla.
              </p>
              <p className="enlace-grupo">{enlaceDeGrupo(clave)}</p>
              <div className="acciones">
                <button
                  type="button"
                  onClick={() => void mandar(mensajeDeGrupo(clave), 'el chat del grupo')}
                >
                  {puedeCompartir ? 'Mandar al grupo' : 'Copiar mensaje para el grupo'}
                </button>
                <button type="button" className="secundario" onClick={() => void nuevo()}>
                  Crear otro enlace
                </button>
                <button type="button" className="secundario" onClick={() => void cerrar()}>
                  Cerrar registro
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="suave">
                Un solo enlace para todos, en lugar de mandar un código a cada quien. Las cuentas no
                pueden entrar hasta que tú o el comité las aprueben.
              </p>
              <div>
                <button type="button" onClick={() => void cambiar('POST', 'Enlace creado.')}>
                  Crear enlace
                </button>
              </div>
            </>
          )
        }
      </Carga>
    </Seccion>
  )
}
