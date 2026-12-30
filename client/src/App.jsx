import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom';
import {AuthProvider} from './context/AuthContext';
import Register from './pages/Register';
import CheckEmail from './pages/CheckEmail';
import VerifyEmail from './pages/VerifyEmail';
import Auth from './components/Gate';
export default function App(){return <BrowserRouter><AuthProvider><Routes>
<Route path="/register" element={<Register/>}/>
<Route path="/check-email" element={<Auth><CheckEmail/></Auth>}/>
<Route path="/verify-email" element={<Auth><VerifyEmail/></Auth>}/>
<Route path="*" element={<Navigate to="/register"/>}/>
</Routes></AuthProvider></BrowserRouter>}
