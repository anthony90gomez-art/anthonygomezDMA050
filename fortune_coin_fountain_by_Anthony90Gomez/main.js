// Import map for future-proofing, though not strictly necessary for this simple setup
// but good practice if more modules were to be added.
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let audioContextStarted = false; // Flag to track if audio context has been started

// Variable to hold the looping water sound source
let waterSoundSource = null;
// Variable to hold the timeout for the recursive bell sound scheduling
let bellSoundTimeout = null;

// Array of all calming bell and whistle sound URLs
const calmingSounds = [
    'calming_bell.mp3',
    'calming_bell_2.mp3',
    'calming_bell_3.mp3',
    'small_whistle.mp3'
];

// Function to load and play a sound
async function playSound(url, volume = 1, loop = false) {
    if (!audioContextStarted) {
        // Attempt to resume context if not started, or it's suspended
        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }
        audioContextStarted = true;
    }

    try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.loop = loop; // Set loop property

        const gainNode = audioContext.createGain();
        gainNode.gain.value = volume;

        source.connect(gainNode);
        gainNode.connect(audioContext.destination);

        source.start(0);

        return source; // Return the source node if it's a looping sound we might want to stop later
    } catch (error) {
        console.error('Error playing sound:', error);
        return null;
    }
}

// Fortunes focused on "the good things about life"
const fortunes = [
    "The sun shines brightly on your path.",
    "Embrace joy; it is always within reach.",
    "A moment of peace will bring great clarity.",
    "Your heart is full of kindness, share it generously.",
    "Simple pleasures bring the greatest contentment.",
    "Cherish the connections you have.",
    "Discover beauty in the everyday.",
    "Laughter is the best medicine, and it's yours to share.",
    "Find gratitude in every experience.",
    "The warmth of friendship surrounds you.",
    "Your spirit is resilient and bright.",
    "Love is a guiding star in your life.",
    "A peaceful mind brings endless happiness.",
    "Small joys create a rich life.",
    "Your positive energy is contagious.",
    "Opportunities for happiness abound.",
    "Kindness brings its own reward.",
    "The beauty of nature surrounds you.",
    "Enjoy the simple moments, for they are precious.",
    "Every day holds a chance for new beginnings.",
    "Your inner strength is a source of joy.",
    "Spread happiness wherever you go.",
    "A grateful heart attracts abundance."
];

const coinElement = document.getElementById('coin');
const fortuneDisplay = document.getElementById('fortuneDisplay');
const fountainContainer = document.getElementById('fountainContainer');

let isTossing = false; // Prevent multiple tosses at once
let isDragging = false;
let startX, startY; // Mouse/touch start coordinates
let initialCoinX, initialCoinY; // Coin's position relative to fountain-container when drag starts

// Define the coin's "rest" position
const REST_TOP_OFFSET = 60; // Corresponds to bottom: 60px
const COIN_HEIGHT = 50;
const COIN_WIDTH = 50;
const FOUNTAIN_HEIGHT = 250;
const FOUNTAIN_WIDTH = 250;

const DEFAULT_COIN_TOP = FOUNTAIN_HEIGHT - REST_TOP_OFFSET - COIN_HEIGHT; // 250 - 60 - 50 = 140
const DEFAULT_COIN_LEFT = (FOUNTAIN_WIDTH - COIN_WIDTH) / 2; // (250 - 50) / 2 = 100

// Set coin to default position initially (overrides any potentially conflicting CSS)
coinElement.style.top = `${DEFAULT_COIN_TOP}px`;
coinElement.style.left = `${DEFAULT_COIN_LEFT}px`;
coinElement.style.transform = 'translateX(0)'; // Already handled by JS left for simplicity

coinElement.addEventListener('mousedown', startDrag);
coinElement.addEventListener('touchstart', startDrag, { passive: true });

function startDrag(e) {
    if (isTossing) return;

    isDragging = true;
    coinElement.classList.add('dragging');
    fortuneDisplay.textContent = '...dragging...';
    
    // Disable CSS transitions during drag
    coinElement.style.transition = 'none';

    // Get initial mouse/touch coordinates
    startX = e.clientX || e.touches[0].clientX;
    startY = e.clientY || e.touches[0].clientY;

    // Get coin's current position relative to its offsetParent (fountainContainer)
    initialCoinX = coinElement.offsetLeft;
    initialCoinY = coinElement.style.top ? parseFloat(coinElement.style.top) : coinElement.offsetTop;

    document.addEventListener('mousemove', dragCoin);
    document.addEventListener('touchmove', dragCoin, { passive: true });
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('touchend', endDrag);

    // Prevent default drag behavior (e.g., image drag)
    e.preventDefault();
}

function dragCoin(e) {
    if (!isDragging) return;

    const currentX = e.clientX || e.touches[0].clientX;
    const currentY = e.clientY || e.touches[0].clientY;

    const dx = currentX - startX;
    const dy = currentY - startY;

    let newX = initialCoinX + dx;
    let newY = initialCoinY + dy;

    // Boundary checks within fountain-container
    const containerRect = fountainContainer.getBoundingClientRect();
    const coinRect = coinElement.getBoundingClientRect();

    // Ensure coin stays within the fountain-container's horizontal bounds
    newX = Math.max(0, Math.min(newX, containerRect.width - coinRect.width));
    // Ensure coin stays within the fountain-container's vertical bounds, allowing it to go slightly above
    newY = Math.max(-coinRect.height, Math.min(newY, containerRect.height - coinRect.height));
    
    coinElement.style.left = `${newX}px`;
    coinElement.style.top = `${newY}px`;
}

async function endDrag(e) {
    if (!isDragging) return;

    isDragging = false;
    coinElement.classList.remove('dragging');
    fortuneDisplay.textContent = 'Drag the coin to toss it into the fountain!';

    document.removeEventListener('mousemove', dragCoin);
    document.removeEventListener('touchmove', dragCoin);
    document.removeEventListener('mouseup', endDrag);
    document.removeEventListener('touchend', endDrag);

    // Re-enable CSS transitions
    coinElement.style.transition = 'all 0.2s ease-out';

    const currentX = coinElement.offsetLeft;
    const currentY = coinElement.offsetTop;

    const distanceMoved = Math.sqrt(
        Math.pow(currentX - DEFAULT_COIN_LEFT, 2) +
        Math.pow(currentY - DEFAULT_COIN_TOP, 2)
    );

    const tossThreshold = 50; // Minimum distance to consider it a toss

    if (distanceMoved > tossThreshold) {
        // It's a toss!
        await tossCoin();
    } else {
        // Snap back to original position
        coinElement.style.left = `${DEFAULT_COIN_LEFT}px`;
        coinElement.style.top = `${DEFAULT_COIN_TOP}px`;
        coinElement.style.transform = 'translateX(0)'; // Reset transform from drag, if any
        coinElement.style.opacity = '1';
        coinElement.style.zIndex = '15';
    }
}

async function tossCoin() {
    if (isTossing) return;

    isTossing = true;
    fortuneDisplay.textContent = '...tossing...';

    // Set coin to the standard starting position for the animation
    coinElement.style.left = `${DEFAULT_COIN_LEFT}px`;
    coinElement.style.top = `${DEFAULT_COIN_TOP}px`;
    coinElement.style.transform = 'translateX(0)'; // Ensure initial transform is reset
    coinElement.style.opacity = '1';
    coinElement.style.zIndex = '15'; // Ensure coin is above water

    // Remove animation class before adding it again to restart animation
    coinElement.classList.remove('toss-animation');
    void coinElement.offsetWidth; // Force reflow to ensure class removal is applied
    
    await playSound('coin_toss.mp3', 0.8); // Play coin toss sound

    coinElement.classList.add('toss-animation');

    // Listen for the end of the animation
    coinElement.addEventListener('animationend', handleAnimationEnd, { once: true });
}

async function handleAnimationEnd() {
    await playSound('water_splash.mp3', 0.7); // Play splash sound

    // Remove animation class after it ends to reset for next toss
    coinElement.classList.remove('toss-animation');

    // Get a random fortune
    const randomFortune = fortunes[Math.floor(Math.random() * fortunes.length)];
    fortuneDisplay.textContent = randomFortune;

    isTossing = false;
    
    // After landing, ensure the coin stays in its final 'in water' state
    coinElement.style.transition = 'none'; // Prevent transition on next drag
    // The CSS animation @100% already handles opacity and scale, z-index.
    // Ensure the top/left are kept consistent if needed for future interactions
    // For now, it will stay in the position defined by the 100% keyframe.
}

// Function to play a bell sound and schedule the next one
async function playBellAndScheduleNext() {
    if (!audioContextStarted) {
        return; // Don't play or schedule if context isn't started
    }

    // Ensure audio context is resumed if suspended
    if (audioContext.state === 'suspended') {
        await audioContext.resume();
    }

    // Randomly select a calming sound (bell or whistle)
    const randomSoundUrl = calmingSounds[Math.floor(Math.random() * calmingSounds.length)];
    
    // Play the selected calming sound
    // Adjust volume slightly if it's the whistle to keep it subtle
    const volume = randomSoundUrl === 'small_whistle.mp3' ? 0.15 : 0.2; 
    playSound(randomSoundUrl, volume);

    // Schedule the next calming sound with a random delay
    const minDelay = 2000; // 2 seconds (more frequent as requested)
    const maxDelay = 7000; // 7 seconds
    const randomDelay = Math.random() * (maxDelay - minDelay) + minDelay;

    bellSoundTimeout = setTimeout(() => {
        playBellAndScheduleNext(); // Schedule the next sound recursively
    }, randomDelay);
}

// Initial state cleanup in case of page refresh mid-animation (not strictly necessary but good for robustness)
document.addEventListener('DOMContentLoaded', () => {
    coinElement.classList.remove('toss-animation');
    // Ensure coin is in its default position
    coinElement.style.top = `${DEFAULT_COIN_TOP}px`;
    coinElement.style.left = `${DEFAULT_COIN_LEFT}px`;
    coinElement.style.transform = 'translateX(0)';
    coinElement.style.opacity = '1';
    coinElement.style.zIndex = '15';

    // Start ambient water sound and schedule bells after a user interaction to satisfy browser autoplay policies
    document.body.addEventListener('click', async () => {
        if (!waterSoundSource) { // Only play if not already playing
            await playSound('calm_water.mp3', 0.3, true).then(source => {
                waterSoundSource = source;
            });
            // Start the recurring bell schedule immediately after the water sound
            playBellAndScheduleNext();
        }
    }, { once: true }); // Only need to listen for the first click
});