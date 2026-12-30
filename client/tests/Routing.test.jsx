import {render, screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ProtectedRoute from '../src/components/ProtectedRoute';
import {AuthProvider} from '../src/context/AuthContext';
import {Routes, Route} from 'react-router-dom';

it('requires login for a protected route', () => {
 render(<MemoryRouter initialEntries={['/dashboard']}><AuthProvider initialUser={null}><Routes>
 <Route element={<ProtectedRoute/>}><Route path="/dashboard" element={<p>Private</p>}/></Route>
 <Route path="/login" element={<p>Sign in</p>}/>
 </Routes></AuthProvider></MemoryRouter>);
 expect(screen.getByText('Sign in')).toBeInTheDocument();
});
