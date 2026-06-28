import { useState, useEffect } from 'react';
import SetupScreen from './SetupScreen.jsx';
import PlinkoScreen from './PlinkoScreen.jsx';

export default function App() {
  const [game, setGame] = useState(null);
  const [isDark, setIsDark] = useState(true);

  const [people, setPeople] = useState(['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank']);
  const [cats, setCats] = useState(['Team A', 'Team B', 'Team C', 'Team D', 'Team E', 'Team F', 'Team G', 'Team H']);
  const [speed, setSpeed] = useState('fast');

  useEffect(() => {
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = () => setIsDark(d => !d);

  const handleStart = () => {
    setGame({ people, categories: cats, speed });
  };

  const handleBack = () => {
    setGame(null);
  };

  if (game) {
    return (
      <PlinkoScreen
        people={game.people}
        categories={game.categories}
        speed={game.speed}
        onBack={handleBack}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <SetupScreen
      people={people} setPeople={setPeople}
      cats={cats} setCats={setCats}
      speed={speed} setSpeed={setSpeed}
      onStart={handleStart}
      isDark={isDark}
      onToggleTheme={toggleTheme}
    />
  );
}
