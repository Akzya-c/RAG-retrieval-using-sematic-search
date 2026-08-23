import React, { useState } from 'react';

export const AuthModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (data.access_token) {
      localStorage.setItem('auth_token', data.access_token);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl w-full max-w-md">
        <h2 className="text-xl font-semibold text-white mb-4">Account Login</h2>
        <input 
          type="email" 
          placeholder="Email address" 
          value={email} 
          onChange={e => setEmail(e.target.value)} 
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-white mb-3" 
        />
        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={e => setPassword(e.target.value)} 
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-white mb-4" 
        />
        <button type="submit" className="w-full py-2.5 bg-blue-600 rounded-lg text-white font-medium">
          Sign In
        </button>
      </form>
    </div>
  );
};