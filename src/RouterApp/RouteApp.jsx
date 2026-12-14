import { Route, Routes } from 'react-router-dom'
import Dashboard from '../pages/Dashboard'
import User from '../pages/User'
import Houses from '../pages/Houses'
import HousePost from '../pages/HousePost'
import Category from '../pages/Category'
import Location from '../pages/Location'
import Notification from '../pages/Notification'

function RouteApp() {
  return (
    <>
      <Routes>
        <Route index element={<Dashboard/>}></Route>
        <Route path='/user' element={<User/>} ></Route>
        <Route path='/category' element={<Category/>} ></Route>
        <Route path='/house' element={<Houses/>} ></Route>
        <Route path='/housepost' element={<HousePost/>} ></Route>
        <Route path='/location' element={<Location/>} ></Route>
        <Route path='/notification' element={<Notification/>} ></Route>
      </Routes>
    </>
  )
}

export default RouteApp
