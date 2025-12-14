// Game State
let humanScore = 0;
let aiScore = 0;
let history = [];
let totalMoves = 0;
let winStreak = 0;
let coins = 100;
let powerUses = 0;
let aiCorrectPredictions = 0;
let activePowerup = null;
let specialMoveActive = false;
let playerLevel = 1;
let matchGoal = 10;
let aiModes = ['Adaptive', 'Random', 'Mirror', 'Counter'];
let currentAIMode = 'Adaptive';
let challenges = {
  winStreak: { target: 3, completed: false, progress: 0 },
  usePowerups: { target: 5, completed: false, progress: 0 },
  beatWithAll: { target: 3, completed: false, progress: 0, moves: [] },
  totalMoves: { target: 10, completed: false, progress: 0 }
};

// Emoji mapping for choices
const choiceEmojis = {
  rock: "✊",
  paper: "✋",
  scissors: "✌️"
};

// Powerup costs
const powerupCosts = {
  double: 20,
  reveal: 15,
  freeze: 25
};

// Special move costs
const specialMoveCosts = {
  random: 10,
  copy: 15
};

// Initialize game
function initGame() {
  updateUI();
  updateChallengesUI();
}

// Get AI level based on history length
function getAILevel() {
  if (history.length < 5) return 1;
  if (history.length < 15) return 2;
  if (history.length < 30) return 3;
  return 4;
}

// AI Move with different modes
function aiMove() {
  // Check if freeze powerup is active
  if (activePowerup === 'freeze' && history.length > 0) {
    // AI repeats last move when frozen
    return history[history.length - 1];
  }
  
  // Switch AI modes based on game state
  if (currentAIMode === 'Random' || history.length < 3) {
    return randomMove();
  } else if (currentAIMode === 'Mirror' && history.length > 0) {
    // Mirror mode - copy player's last move
    return history[history.length - 1];
  } else if (currentAIMode === 'Counter' && history.length > 0) {
    // Counter mode - counter player's last move
    return counterMove(history[history.length - 1]);
  } else {
    // Adaptive mode - original pattern detection
    return adaptiveMove();
  }
}

function adaptiveMove() {
  const last = history.slice(-3).join(",");
  let patternCount = {};

  for(let i = 0; i < history.length - 3; i++){
    const seq = history.slice(i, i + 3).join(",");
    const next = history[i + 3];
    if(seq === last){
      patternCount[next] = (patternCount[next] || 0) + 1;
    }
  }

  let predicted = Object.keys(patternCount)
    .sort((a, b) => patternCount[b] - patternCount[a])[0];

  if(!predicted) return randomMove();

  // Track if prediction was correct (for accuracy calculation)
  const nextHumanMove = history.length > 0 ? history[history.length - 1] : null;
  if (nextHumanMove === predicted) {
    aiCorrectPredictions++;
  }

  return counterMove(predicted);
}

function randomMove(){
  return ["rock","paper","scissors"][Math.floor(Math.random() * 3)];
}

function counterMove(move){
  if(move === "rock") return "paper";
  if(move === "paper") return "scissors";
  return "rock";
}

// Activate powerup
function activatePowerup(type) {
  if (coins < powerupCosts[type]) {
    showMessage(`Not enough coins! Need ${powerupCosts[type]} coins.`, 'error');
    return;
  }
  
  coins -= powerupCosts[type];
  activePowerup = type;
  
  // Update UI
  document.querySelectorAll('.powerup-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(type === 'double' ? 'doublePoints' : 
                        type === 'reveal' ? 'revealAi' : 'freezeAi').classList.add('active');
  
  showMessage(`${type === 'double' ? 'Double Points' : type === 'reveal' ? 'Reveal AI Move' : 'Freeze AI'} activated!`, 'powerup');
  powerUses++;
  
  // Update challenge progress
  challenges.usePowerups.progress++;
  updateChallengesUI();
  
  updateUI();
}

// Use special move
function useSpecialMove(type) {
  if (coins < specialMoveCosts[type]) {
    showMessage(`Not enough coins! Need ${specialMoveCosts[type]} coins.`, 'error');
    return;
  }
  
  coins -= specialMoveCosts[type];
  specialMoveActive = type;
  
  showMessage(`${type === 'random' ? 'Randomizer' : 'Copycat'} activated for next move!`, 'special');
  updateUI();
}

// Play a round
function play(humanChoice) {
  // Apply special move if active
  if (specialMoveActive === 'random') {
    const choices = ['rock', 'paper', 'scissors'];
    humanChoice = choices[Math.floor(Math.random() * 3)];
    showMessage(`Randomizer chose ${humanChoice.toUpperCase()} for you!`, 'special');
  } else if (specialMoveActive === 'copy' && history.length > 0) {
    // Copy AI's last move (we need to know what it was)
    // For now, we'll copy player's last move as a simple implementation
    humanChoice = history.length > 0 ? history[history.length - 1] : humanChoice;
    showMessage(`Copycat used! Playing ${humanChoice.toUpperCase()}`, 'special');
  }
  
  specialMoveActive = false;
  
  // If reveal powerup is active, show AI move before playing
  let aiChoice = aiMove();
  if (activePowerup === 'reveal') {
    showMessage(`AI will choose: ${aiChoice.toUpperCase()}`, 'hint');
  }
  
  // Add to history
  history.push(humanChoice);
  totalMoves++;
  
  // Update choice icons with animation
  const humanIcon = document.getElementById("humanChoiceIcon");
  const aiIcon = document.getElementById("aiChoiceIcon");
  
  humanIcon.textContent = choiceEmojis[humanChoice];
  aiIcon.textContent = choiceEmojis[aiChoice];
  
  humanIcon.classList.add("pulse");
  aiIcon.classList.add("pulse");
  
  setTimeout(() => {
    humanIcon.classList.remove("pulse");
    aiIcon.classList.remove("pulse");
  }, 500);
  
  // Determine result
  let resultText = `You chose ${humanChoice.toUpperCase()}, AI chose ${aiChoice.toUpperCase()}. `;
  let resultClass = "";
  let roundResult = "";
  let pointsEarned = 1;
  
  // Check for double points powerup
  if (activePowerup === 'double') {
    pointsEarned = 2;
  }
  
  if(humanChoice === aiChoice){
    resultText += "It's a draw!";
    roundResult = "Draw - No points awarded";
    resultClass = "draw";
    winStreak = 0;
  } else if(
    (humanChoice === "rock" && aiChoice === "scissors") ||
    (humanChoice === "paper" && aiChoice === "rock") ||
    (humanChoice === "scissors" && aiChoice === "paper")
  ){
    humanScore += pointsEarned;
    winStreak++;
    resultText += `You win! +${pointsEarned} point${pointsEarned > 1 ? 's' : ''}`;
    roundResult = `WIN +${pointsEarned}`;
    resultClass = "win";
    
    // Add coins for win
    coins += 10;
    
    // Update beat with all moves challenge
    if (!challenges.beatWithAll.completed && !challenges.beatWithAll.moves.includes(humanChoice)) {
      challenges.beatWithAll.moves.push(humanChoice);
      challenges.beatWithAll.progress = challenges.beatWithAll.moves.length;
    }
  } else {
    aiScore += 1;
    resultText += "AI wins!";
    roundResult = "LOSE";
    resultClass = "lose";
    winStreak = 0;
  }
  
  // Clear active powerup after use
  if (activePowerup === 'double' && resultClass === 'win') {
    activePowerup = null;
    document.querySelectorAll('.powerup-btn').forEach(btn => btn.classList.remove('active'));
  } else if (activePowerup === 'freeze' || activePowerup === 'reveal') {
    activePowerup = null;
    document.querySelectorAll('.powerup-btn').forEach(btn => btn.classList.remove('active'));
  }
  
  // Update challenge progress
  challenges.totalMoves.progress = totalMoves;
  challenges.winStreak.progress = Math.max(challenges.winStreak.progress, winStreak);
  
  // Check if challenges are completed
  checkChallenges();
  
  // Update UI
  updateUI(resultText, roundResult, resultClass);
  
  // Check if match is complete
  if (humanScore >= matchGoal || aiScore >= matchGoal) {
    endMatch();
  }
  
  // Randomly change AI mode sometimes
  if (Math.random() < 0.1) {
    currentAIMode = aiModes[Math.floor(Math.random() * aiModes.length)];
    showMessage(`AI switched to ${currentAIMode} mode!`, 'ai');
  }
}

// Update all UI elements
function updateUI(resultText = "", roundResult = "", resultClass = "") {
  document.getElementById("humanScore").innerText = humanScore;
  document.getElementById("aiScore").innerText = aiScore;
  document.getElementById("totalMoves").innerText = totalMoves;
  
  // Calculate win rate
  const winRate = totalMoves > 0 ? Math.round((humanScore / totalMoves) * 100) : 0;
  document.getElementById("winRate").innerText = winRate + "%";
  
  // Calculate AI accuracy
  const aiAccuracy = totalMoves > 0 ? Math.round((aiCorrectPredictions / totalMoves) * 100) : 0;
  document.getElementById("aiAccuracy").innerText = aiAccuracy + "%";
  
  // Update other stats
  document.getElementById("streak").innerText = winStreak;
  document.getElementById("coins").innerText = coins;
  document.getElementById("powerUses").innerText = powerUses;
  document.getElementById("playerLevel").innerText = playerLevel;
  document.getElementById("aiMode").innerText = currentAIMode;
  
  // Update match progress
  const totalScore = humanScore + aiScore;
  const progressPercent = (totalScore / (matchGoal * 2)) * 100;
  document.getElementById("matchProgress").style.width = `${progressPercent}%`;
  document.getElementById("progressText").innerText = `${totalScore}/${matchGoal * 2}`;
  
  // Update result display
  if (resultText) {
    document.getElementById("result").innerHTML = `<div>${resultText}</div><div style="font-size: 18px; margin-top: 10px;">${roundResult}</div>`;
    document.getElementById("result").className = `result-display ${resultClass}`;
  }
  
  // Update powerup buttons based on coins
  document.querySelectorAll('.powerup-btn').forEach(btn => {
    const type = btn.id === 'doublePoints' ? 'double' : 
                 btn.id === 'revealAi' ? 'reveal' : 'freeze';
    btn.disabled = coins < powerupCosts[type];
  });
  
  // Update special move buttons
  document.querySelectorAll('.special-btn').forEach(btn => {
    const type = btn.textContent.includes('Randomizer') ? 'random' : 'copy';
    btn.disabled = coins < specialMoveCosts[type];
  });
}

// Check and update challenges
function checkChallenges() {
  // Win streak challenge
  if (!challenges.winStreak.completed && challenges.winStreak.progress >= challenges.winStreak.target) {
    challenges.winStreak.completed = true;
    completeChallenge('challenge1', 50);
  }
  
  // Use powerups challenge
  if (!challenges.usePowerups.completed && challenges.usePowerups.progress >= challenges.usePowerups.target) {
    challenges.usePowerups.completed = true;
    completeChallenge('challenge2', 30);
  }
  
  // Beat with all moves challenge
  if (!challenges.beatWithAll.completed && challenges.beatWithAll.progress >= challenges.beatWithAll.target) {
    challenges.beatWithAll.completed = true;
    completeChallenge('challenge3', 100);
  }
  
  // Total moves challenge
  if (!challenges.totalMoves.completed && challenges.totalMoves.progress >= challenges.totalMoves.target) {
    challenges.totalMoves.completed = true;
    completeChallenge('challenge4', 20);
  }
}

// Complete a challenge
function completeChallenge(challengeId, reward) {
  coins += reward;
  const challengeElement = document.getElementById(challengeId);
  challengeElement.classList.add('completed');
  challengeElement.innerHTML += `<div style="color: var(--success); font-size: 12px; margin-top: 5px;">COMPLETED +${reward} coins</div>`;
  
  showMessage(`Challenge completed! +${reward} coins`, 'success');
  updateUI();
}

// Update challenges UI
function updateChallengesUI() {
  // Challenge 1: Win streak
  document.getElementById('challenge1').querySelector('div').innerHTML = `
    <strong>Win ${challenges.winStreak.target} games in a row</strong>
    <div style="font-size: 14px; color: var(--text-secondary)">Progress: ${challenges.winStreak.progress}/${challenges.winStreak.target}</div>
  `;
  
  // Challenge 2: Use powerups
  document.getElementById('challenge2').querySelector('div').innerHTML = `
    <strong>Use ${challenges.usePowerups.target} power-ups</strong>
    <div style="font-size: 14px; color: var(--text-secondary)">Progress: ${challenges.usePowerups.progress}/${challenges.usePowerups.target}</div>
  `;
  
  // Challenge 3: Beat with all moves
  document.getElementById('challenge3').querySelector('div').innerHTML = `
    <strong>Beat AI with each move</strong>
    <div style="font-size: 14px; color: var(--text-secondary)">Progress: ${challenges.beatWithAll.progress}/${challenges.beatWithAll.target}</div>
  `;
  
  // Challenge 4: Total moves
  document.getElementById('challenge4').querySelector('div').innerHTML = `
    <strong>Reach ${challenges.totalMoves.target} total moves</strong>
    <div style="font-size: 14px; color: var(--text-secondary)">Progress: ${challenges.totalMoves.progress}/${challenges.totalMoves.target}</div>
  `;
}

// End match
function endMatch() {
  let message = "";
  if (humanScore >= matchGoal) {
    message = `🎉 VICTORY! You won the match ${humanScore}-${aiScore}! 🎉`;
    coins += 100;
    playerLevel++;
    showMessage(`Level Up! Now Level ${playerLevel} +100 coins`, 'levelup');
  } else {
    message = `💀 DEFEAT! AI won the match ${aiScore}-${humanScore}. Try again! 💀`;
  }
  
  document.getElementById("result").innerHTML = `<div style="font-size: 28px;">${message}</div>`;
  document.getElementById("result").className = `result-display ${humanScore >= matchGoal ? 'win' : 'lose'}`;
  
  // Disable choice buttons temporarily
  document.querySelectorAll('.choice-btn').forEach(btn => {
    btn.disabled = true;
    setTimeout(() => btn.disabled = false, 3000);
  });
}

// Reset game
function resetGame() {
  humanScore = 0;
  aiScore = 0;
  history = [];
  totalMoves = 0;
  winStreak = 0;
  powerUses = 0;
  aiCorrectPredictions = 0;
  activePowerup = null;
  specialMoveActive = false;
  
  // Reset choice icons
  document.getElementById("humanChoiceIcon").textContent = "?";
  document.getElementById("aiChoiceIcon").textContent = "?";
  
  // Update UI
  updateUI("Game reset! Make your first move to start again.", "First to 10 wins!", "");
  
  // Animation
  document.querySelector(".reset-btn").classList.add("pulse");
  setTimeout(() => {
    document.querySelector(".reset-btn").classList.remove("pulse");
  }, 500);
}

// Start daily challenge
function startChallenge() {
  showMessage("Daily Challenge: Win 5 games with a 70% win rate!", 'challenge');
}

// Show hint
function showHint() {
  if (coins < 5) {
    showMessage("Not enough coins for a hint!", 'error');
    return;
  }
  
  coins -= 5;
  
  let hint = "";
  if (history.length < 3) {
    hint = "The AI is playing randomly at first. Try establishing a pattern.";
  } else {
    const lastThree = history.slice(-3);
    const mostCommon = findMostCommonMove(lastThree);
    hint = `You've been playing ${mostCommon.toUpperCase()} recently. Try switching it up!`;
  }
  
  showMessage(`💡 HINT: ${hint}`, 'hint');
  updateUI();
}

// Find most common move in array
function findMostCommonMove(moves) {
  const counts = {rock: 0, paper: 0, scissors: 0};
  moves.forEach(move => counts[move]++);
  
  if (counts.rock >= counts.paper && counts.rock >= counts.scissors) return 'rock';
  if (counts.paper >= counts.rock && counts.paper >= counts.scissors) return 'paper';
  return 'scissors';
}

// Show message
function showMessage(text, type) {
  const messageDiv = document.createElement('div');
  messageDiv.textContent = text;
  messageDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'error' ? 'rgba(231, 76, 60, 0.9)' : 
                 type === 'success' ? 'rgba(46, 204, 113, 0.9)' : 
                 type === 'powerup' ? 'rgba(108, 124, 255, 0.9)' :
                 type === 'special' ? 'rgba(139, 92, 246, 0.9)' :
                 type === 'hint' ? 'rgba(243, 156, 18, 0.9)' :
                 type === 'levelup' ? 'rgba(155, 89, 182, 0.9)' :
                 type === 'ai' ? 'rgba(255, 126, 179, 0.9)' :
                 'rgba(0, 0, 0, 0.8)'};
    color: white;
    padding: 15px 20px;
    border-radius: 10px;
    z-index: 1000;
    font-weight: 600;
    box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    animation: slideIn 0.3s ease;
  `;
  
  document.body.appendChild(messageDiv);
  
  setTimeout(() => {
    messageDiv.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => document.body.removeChild(messageDiv), 300);
  }, 3000);
}

// Add CSS for message animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);

// Initialize game
initGame();