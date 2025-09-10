// Re-export useAuth from AuthContext
export { useAuth } from '../contexts/AuthContext';
export default function() {
  return useAuth();
}
