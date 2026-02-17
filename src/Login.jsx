import { useState } from 'react'
import './Login.css'

const API_BASE = 'https://simpletokengenerator.onrender.com'

export default function Login() {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [token, setToken] = useState(localStorage.getItem('st_token') || '')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [protectedResp, setProtectedResp] = useState(null)

  async function handleLogin(e) {
    e && e.preventDefault()
    setMessage('')
    setProtectedResp(null)
    setLoading(true)
    try {
      const url = `${API_BASE}/api/Users/Login?UName=${encodeURIComponent(
        user
      )}&Pass=${encodeURIComponent(pass)}`
      const res = await fetch(url, { method: 'POST' })
      const text = await res.text()
      const contentType = res.headers.get('content-type') || ''

      // Determine whether response contains a token or an error message.
      let tok = ''
      let serverMsg = ''
      if (contentType.includes('application/json')) {
        try {
          const j = JSON.parse(text)
          tok = j.token || j.access_token || ''
          if (!tok) serverMsg = j.message || JSON.stringify(j)
        } catch (e) {
          serverMsg = text
        }
      } else {
        // If the API returns plain text, check whether it looks like a JWT.
        const trimmed = (text || '').toString().trim()
        const jwtRegex = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
        if (jwtRegex.test(trimmed)) {
          tok = trimmed
        } else {
          serverMsg = trimmed
        }
      }

      if (!res.ok && !tok) {
        setMessage(serverMsg || `Szerverhiba: ${res.status}`)
      } else if (!tok) {
        setMessage(serverMsg || 'Nem kaptunk tokent. Ellenőrizd a felhasználót/jelszót.')
      } else {
        setToken(tok)
        localStorage.setItem('st_token', tok)
        setMessage('Sikeres bejelentkezés — token elmentve.')
      }
    } catch (err) {
      setMessage('Hiba a bejelentkezés során: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  async function callProtected() {
    setMessage('')
    setProtectedResp(null)
    if (!token) {
      setMessage('Nincs token — jelentkezz be először.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/api/Users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const contentType = res.headers.get('content-type') || ''
      let data
      if (contentType.includes('application/json')) data = await res.json()
      else data = await res.text()
      setProtectedResp(data)
    } catch (err) {
      setMessage('Hiba a védett végpont hívásakor: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-root">
      <form className="login-card" onSubmit={handleLogin}>
        <h2>Bejelentkezés</h2>
        <label>
          Felhasználó
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="felhasznalo"
            required
          />
        </label>
        <label>
          Jelszó
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="jelszo"
            required
          />
        </label>
        <div className="buttons">
          <button type="submit" disabled={loading} className="primary">
            {loading ? 'Kérlek várj...' : 'Bejelentkezés'}
          </button>
          <button
            type="button"
            onClick={callProtected}
            disabled={loading}
            className="secondary"
          >
            Hívja a védett végpontot
          </button>
        </div>
        {message && <div className="message">{message}</div>}
        {token && (
          <div className="token">
            <strong>Token:</strong>
            <textarea readOnly value={token}></textarea>
          </div>
        )}
        {protectedResp && (
          <div className="protected">
            <strong>Védett válasz:</strong>
            <pre>{typeof protectedResp === 'string' ? protectedResp : JSON.stringify(protectedResp, null, 2)}</pre>
          </div>
        )}
      </form>
    </div>
  )
}
