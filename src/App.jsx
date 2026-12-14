import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import RouteApp from './RouterApp/RouteApp'
import Sidebar from './Components/Sidebar'


function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Sidebar/>
      <RouteApp/>
    </>
  )
}

export default App
