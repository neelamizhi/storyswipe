import React from "react"; 
import { useState } from 'react'
import { supabase } from './supabase'

export default function Auth({ onAuthenticated }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        onAuthenticated?.(data.user)
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username,
              display_name: displayName,
            },
          },
        })

        if (error) throw error

        if (data.session) {
          onAuthenticated?.(data.user)
        } else {
          setMessage('Account created! Check your email to verify your account.')
        }
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: '#100b19',
      color: 'white',
      padding: '20px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: '#1c1427',
        padding: '32px',
        borderRadius: '20px',
        border: '1px solid #382647',
      }}>
        <h1 style={{ textAlign: 'center', marginBottom: '8px' }}>
          StorySwipe 📚
        </h1>

        <p style={{ textAlign: 'center', color: '#b9a8c9' }}>
          {isLogin
            ? 'Welcome back, storyteller.'
            : 'Join the StorySwipe community.'}
        </p>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <input
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={inputStyle}
              />

              <input
                placeholder="Display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                style={inputStyle}
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />

          <input
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={loading}
            style={buttonStyle}
          >
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'Log In'
                : 'Create Account'}
          </button>
        </form>

        {message && (
          <p style={{ color: '#d8b4fe', textAlign: 'center', marginTop: '16px' }}>
            {message}
          </p>
        )}

        <p style={{ textAlign: 'center', marginTop: '24px' }}>
          {isLogin
            ? "Don't have an account?"
            : 'Already have an account?'}
        </p>

        <button
          onClick={() => {
            setIsLogin(!isLogin)
            setMessage('')
          }}
          style={{
            ...buttonStyle,
            background: 'transparent',
            border: '1px solid #8b5cf6',
          }}
        >
          {isLogin ? 'Sign Up' : 'Log In'}
        </button>
      </div>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '13px',
  marginBottom: '14px',
  borderRadius: '10px',
  border: '1px solid #493458',
  background: '#110c19',
  color: 'white',
  boxSizing: 'border-box',
}

const buttonStyle = {
  width: '100%',
  padding: '14px',
  borderRadius: '10px',
  border: 'none',
  background: '#8b5cf6',
  color: 'white',
  fontWeight: 'bold',
  cursor: 'pointer',
  marginTop: '8px',
}