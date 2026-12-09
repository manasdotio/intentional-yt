import Navbar from '@/src/components/Navbar'
import Footer from '@/src/components/Footer'

export default function SiteLayout({ children }) {
  return (
    <div className="container">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  )
}
