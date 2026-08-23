import React from 'react';
import Link from 'next/link';

export const Navbar = ({ user }: { user?: { name: string; email: string } }) => {
  return (
    <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 bg-zinc-950">
      <div className="flex items-center gap-3">
        <span className="font-bold text-white tracking-tight text-lg">CloudSaaS</span>
      </div>
      <div className="flex items-center gap-4">
        {user ? (
          <span className="text-sm text-zinc-400">{user.email}</span>
        ) : (
          <Link href="/login" className="px-4 py-2 text-sm bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-500">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
};