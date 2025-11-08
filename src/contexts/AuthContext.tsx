import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, AuthError } from '@supabase/supabase-js';
import { supabase, Profile } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, studentId?: string) => Promise<{ error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (data) {
      setProfile(data);
    }
    setLoading(false);
  };

  const signUp = async (email: string, password: string, fullName: string, studentId?: string) => {
    console.log('=== Starting signup process ===');
    console.log('Email:', email);
    console.log('Name:', fullName);
    
    try {
      // 1) First, check if we can access the profiles table
      console.log('Checking profiles table access...');
      const { error: testError } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);
      
      if (testError) {
        console.error('Error accessing profiles table:', testError);
        throw new Error(`Database error: ${testError.message}`);
      }
      console.log('Successfully accessed profiles table');
      
      // 2) Create auth user with metadata
      console.log('Creating auth user...');
      const { data, error: signUpError } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            full_name: fullName,
            student_id: studentId || ''  // Ensure this is always a string
          },
          emailRedirectTo: window.location.origin
        }
      });

      if (signUpError) {
        console.error('Auth signup error:', signUpError);
        throw signUpError;
      }

      console.log('Auth signup successful, user ID:', data.user?.id);
      
      if (!data.user) {
        throw new Error('No user data returned from signup');
      }
      
      const userId = data.user.id;
      console.log('User ID:', userId);
      
      // 3) Try to manually insert the profile
      console.log('Attempting to create profile...');
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          { 
            id: userId, 
            full_name: fullName, 
            student_id: studentId || null,
            campus_block: null,  // This will be set later in profile setup
            total_distance: 0,
            total_co2_saved: 0
          }
        ]);
      
      if (profileError) {
        console.error('Profile creation failed:', profileError);
        console.error('Error details:', {
          code: profileError.code,
          details: profileError.details,
          hint: profileError.hint,
          message: profileError.message
        });
        
        // Try to get more details about the error
        if (profileError.code === '42501') {
          throw new Error('Permission denied. Check your RLS policies.');
        }
        
        throw profileError;
      }
      
      console.log('Profile created successfully');
      await loadProfile(userId);
      return { error: null };
      
    } catch (error: unknown) {
      console.error('=== SIGNUP ERROR ===');
      console.error('Error details:', error);
      
      // Format the error for the UI
      let errorMessage = 'Failed to create account. Please try again.';
      
      const errorObj = error as Error & { message?: string; status?: number };
      
      if (errorObj?.message?.includes('already registered')) {
        errorMessage = 'This email is already registered. Please log in instead.';
      } else if (errorObj?.message?.includes('password')) {
        errorMessage = 'Password does not meet requirements';
      } else if (errorObj?.message) {
        errorMessage = errorObj.message;
      }
      
      // Create a properly typed error object
      const authError = new Error(errorMessage) as AuthError;
      authError.status = errorObj?.status || 500;
      
      return { error: authError };
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const updateProfile = async (data: Partial<Profile>) => {
    if (!user) {
      console.error('Cannot update profile: No user is logged in');
      throw new Error('No user is logged in');
    }

    try {
      console.log('Updating profile with data:', data);
      const { error } = await supabase
        .from('profiles')
        .update({ 
          ...data, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Update profile error:', error);
        throw error;
      }

      console.log('Profile updated successfully, reloading profile...');
      // Always reload from DB so App sees latest (e.g., campus_block)
      await loadProfile(user.id);
    } catch (error) {
      console.error('Error in updateProfile:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signUp, signIn, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
