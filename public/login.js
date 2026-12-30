const form = document.getElementById('form')
const input = document.getElementById('passcode')
const message = document.getElementById('message')

// Only ever go to our own pages after signing in.
const wanted = new URLSearchParams(location.search).get('next')
const next = wanted === '/screen' ? '/screen' : '/'

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  message.textContent = 'Checking…'
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: input.value }),
    })
    if (response.ok) return location.replace(next)
    const body = await response.json().catch(() => ({}))
    if (response.status === 401) message.textContent = 'That passcode is not right.'
    else if (response.status === 429) message.textContent = `Too many tries. Wait ${body.waitSeconds || 60} seconds.`
    else message.textContent = body.error || 'Something went wrong. Try again.'
  } catch {
    message.textContent = 'No connection. Try again.'
  }
  input.select()
})
