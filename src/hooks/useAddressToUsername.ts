import { useState, useEffect } from 'react';

interface FarcasterUser {
  fid: number;
  username: string;
  displayName: string;
  pfp?: {
    url: string;
  };
}

export function useAddressToUsername(address: string | undefined) {
  const [username, setUsername] = useState<string | null>(null);
  const [user, setUser] = useState<FarcasterUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) {
      setUsername(null);
      setUser(null);
      return;
    }

    const fetchUsername = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/user-by-address?address=${address}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch user');
        }
        
        const data = await response.json();
        
        if (data.user) {
          setUser(data.user);
          setUsername(data.user.username);
        } else {
          setUsername(null);
          setUser(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        setUsername(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsername();
  }, [address]);

  return { username, user, isLoading, error };
}