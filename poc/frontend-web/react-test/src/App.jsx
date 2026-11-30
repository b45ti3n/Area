import { useState } from 'react'
import './App.css'

function ColorPicker() {
  const [color, setColor] = useState('blue')

  return (
    <div>
    <label>
      Pick a colour: 
      <select value={color} onChange={(e) => setColor(e.target.value)}>
        <option value="blue">Blue</option>
        <option value="pink">Pink</option>
        <option value="green">Green</option>
        <option value="red">Red</option>
        <option value="orange">Orange</option>
      </select>
    </label>
    <p style={{color}}>Your colour is {color}</p>
    </div>
  )
}

function App() {
  return (
    <main>
      <h1>My test page</h1>
      <ColorPicker />
    </main>
  )
}

export default App