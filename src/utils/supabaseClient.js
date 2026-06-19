import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase;

const isLive = supabaseUrl && supabaseAnonKey && supabaseUrl !== 'your-supabase-url' && supabaseUrl.includes('supabase.co');

if (isLive) {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
} else {
  // Mock Supabase Client implementation
  console.warn("⚠️ VITE_SUPABASE_URL / KEY not set or default placeholder. Initializing local Supabase simulator.");
  
  const getMockUsers = () => {
    try {
      return JSON.parse(localStorage.getItem('supabase_mock_users') || '[]');
    } catch {
      return [];
    }
  };

  const saveMockUsers = (users) => {
    localStorage.setItem('supabase_mock_users', JSON.stringify(users));
  };

  // Seed default admin and user if not exists
  const seedUsers = getMockUsers();
  if (seedUsers.length === 0) {
    saveMockUsers([
      { email: 'admin@easytax.co.za', password: 'password', id: 'admin-1', role: 'admin', fullName: 'Marc David Sevitz' },
      { email: 'user@easytax.co.za', password: 'password', id: 'user-1', role: 'user', fullName: 'David Dayan' }
    ]);
  }

  let currentSession = null;
  try {
    const cachedSession = localStorage.getItem('supabase_mock_session');
    if (cachedSession) currentSession = JSON.parse(cachedSession);
  } catch {}

  const listeners = [];

  const notifyListeners = (event, session) => {
    listeners.forEach(fn => fn(event, session));
  };

  supabase = {
    auth: {
      signUp: async ({ email, password, options = {} }) => {
        const users = getMockUsers();
        if (users.find(u => u.email === email)) {
          return { data: { user: null }, error: { message: "User already exists." } };
        }
        const role = options.data?.role || 'user';
        const fullName = options.data?.fullName || 'New Taxpayer';
        const newUser = { email, password, id: `user-${Date.now()}`, role, fullName };
        users.push(newUser);
        saveMockUsers(users);

        // Auto login on sign up
        const session = {
          user: {
            id: newUser.id,
            email: newUser.email,
            user_metadata: { role: newUser.role, fullName: newUser.fullName }
          },
          access_token: 'mock-jwt-token'
        };
        currentSession = session;
        localStorage.setItem('supabase_mock_session', JSON.stringify(session));
        notifyListeners('SIGNED_IN', session);

        return { data: { user: session.user, session }, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        const users = getMockUsers();
        const matched = users.find(u => u.email === email && u.password === password);
        if (!matched) {
          return { data: { session: null, user: null }, error: { message: "Invalid login credentials." } };
        }
        const session = {
          user: {
            id: matched.id,
            email: matched.email,
            user_metadata: { role: matched.role, fullName: matched.fullName }
          },
          access_token: 'mock-jwt-token'
        };
        currentSession = session;
        localStorage.setItem('supabase_mock_session', JSON.stringify(session));
        notifyListeners('SIGNED_IN', session);

        return { data: { session, user: session.user }, error: null };
      },
      signOut: async () => {
        currentSession = null;
        localStorage.removeItem('supabase_mock_session');
        notifyListeners('SIGNED_OUT', null);
        return { error: null };
      },
      getSession: async () => {
        return { data: { session: currentSession }, error: null };
      },
      onAuthStateChange: (callback) => {
        listeners.push(callback);
        // Call immediately with current session
        setTimeout(() => {
          callback(currentSession ? 'SIGNED_IN' : 'SIGNED_OUT', currentSession);
        }, 10);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                const idx = listeners.indexOf(callback);
                if (idx !== -1) listeners.splice(idx, 1);
              }
            }
          }
        };
      }
    },
    storage: {
      from: (bucket) => ({
        upload: async (path, file) => {
          console.log(`[Mock Supabase Storage] Uploaded file "${file.name}" to bucket "${bucket}" at path "${path}"`);
          return {
            data: { path, fullPath: `${bucket}/${path}` },
            error: null
          };
        },
        getPublicUrl: (path) => ({
          data: { publicUrl: `https://mock-supabase-storage.local/${bucket}/${path}` }
        })
      })
    }
  };
}

export { supabase };
