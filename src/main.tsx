import React, { Component, type ErrorInfo, type ReactNode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

class AppErrorBoundary extends Component<{children:ReactNode},{hasError:boolean}> {
  state = { hasError:false }
  static getDerivedStateFromError() { return { hasError:true } }
  componentDidCatch(error:Error, info:ErrorInfo) { console.error('LOKA DZ rendering error:', error, info.componentStack) }
  render() {
    if (this.state.hasError) return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#edf4fc',fontFamily:'Arial,sans-serif',color:'#183553'}}><section style={{maxWidth:420,padding:28,borderRadius:22,background:'#fff',boxShadow:'0 15px 50px #18355320',textAlign:'center'}}><div style={{fontSize:30,fontWeight:900,color:'#287bd4'}}>LOKA DZ</div><h1 style={{fontSize:22}}>Un problème est survenu</h1><p style={{fontSize:14,lineHeight:1.6,color:'#61758d'}}>L'application a rencontré une erreur pendant son chargement. Recharge la page. Si le problème continue, contacte l'équipe LOKA DZ.</p><button onClick={() => window.location.reload()} style={{border:0,borderRadius:10,padding:'13px 20px',background:'#287bd4',color:'#fff',fontWeight:700}}>Recharger</button></section></main>
    return this.props.children
  }
}
// PWA: install the service worker and check for new versions on each launch.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) window.location.reload()
    }, { once: true })

    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).then(registration => registration.update()).catch(error => {
      console.warn('LOKA DZ: PWA service worker registration failed:', error)
    })
  })
}

const rootElement=document.getElementById('root')
if(!rootElement){document.body.innerHTML='<main style="padding:30px;font-family:Arial">LOKA DZ : élément principal introuvable. Vérifie index.html.</main>'}
else{
  ReactDOM.createRoot(rootElement).render(<React.StrictMode><AppErrorBoundary><App/></AppErrorBoundary></React.StrictMode>)
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('app-ready')))
}