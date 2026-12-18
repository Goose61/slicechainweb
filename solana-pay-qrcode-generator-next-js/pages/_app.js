import '../styles/globals.css'
import '../styles/qr-terminal.css'
import ClientErrorLogger from '../components/ClientErrorLogger'

function MyApp({ Component, pageProps }) {
  return (
    <>
      <Component {...pageProps} />
      <ClientErrorLogger source="qr-app" />
    </>
  )
}

export default MyApp
