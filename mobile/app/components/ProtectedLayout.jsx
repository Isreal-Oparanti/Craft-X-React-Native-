import { useAuth } from '../context/AuthContext';
import { Redirect } from 'expo-router';

export default function ProtectedLayout({ children }) {
    const { session, loading } = useAuth();
    
    // Don't redirect while loading
    if (loading) {
        return null;
    }
    
    // Redirect to auth if no session
    if (!session) {
        return <Redirect href="/login" />;
    }
    
    // Render children if authenticated
    return children;
}