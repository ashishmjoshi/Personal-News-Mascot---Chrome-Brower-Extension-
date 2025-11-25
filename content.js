(function () {
    // 1. Initialization Check
    if (document.getElementById('mascot-buddy-container')) return;

    console.log("Mascot Buddy: Initializing...");

    // 2. DOM Creation
    const container = document.createElement('div');
    container.id = 'mascot-buddy-container';

    const bubble = document.createElement('div');
    bubble.id = 'mascot-buddy-bubble';
    bubble.innerHTML = `
    <span id="mascot-buddy-text">Hello! I'm ready to help.</span>
    <a id="mascot-buddy-more" target="_blank" style="display:none;">Tell me more ↗</a>
    <div id="mascot-buddy-close">×</div>
  `;

    const img = document.createElement('img');
    img.id = 'mascot-buddy-image';

    // Chroma Key Logic: Load image, remove GREEN, set as src
    const rawImg = new Image();
    // rawImg.crossOrigin = "Anonymous"; // Removed to prevent local CORS issues

    rawImg.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = rawImg.width;
        canvas.height = rawImg.height;

        ctx.drawImage(rawImg, 0, 0);

        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = frame.data;

        // Target: Bright Green (R=0, G=255, B=0)
        // Tolerance: +/- 100 for Green, < 150 for others
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Green Screen Logic: High Green, Low Red/Blue
            if (g > 100 && r < 100 && b < 100) {
                data[i + 3] = 0; // Alpha = 0 (Transparent)
            }
        }

        ctx.putImageData(frame, 0, 0);
        img.src = canvas.toDataURL();
    };

    // Set src AFTER defining onload
    rawImg.src = chrome.runtime.getURL('images/icon128.png');

    // Image Error Handling
    rawImg.onerror = () => {
        console.error("Mascot Buddy: Image failed to load.");
        img.style.display = 'none';
        container.style.background = 'red'; // Fallback
        container.textContent = '🐼';
        container.style.fontSize = '50px';
        container.style.textAlign = 'center';
        container.style.lineHeight = '100px';
    };

    container.appendChild(bubble);
    container.appendChild(img);
    document.documentElement.appendChild(container);

    // 3. State Management
    let isDragging = false;
    let dragStartTime = 0;
    let startX, startY, initialLeft, initialBottom;
    let velocityX = 0, lastMouseX = 0;
    let bubbleTimeout = null;

    // 4. Drag Logic (Robust)
    container.addEventListener('mousedown', (e) => {
        if (e.target.id === 'mascot-buddy-close') return; // Don't drag on close button
        if (e.target.id === 'mascot-buddy-more') return; // Don't drag on link

        isDragging = true;
        dragStartTime = Date.now();

        // Get current position (computed style)
        const rect = container.getBoundingClientRect();

        // Calculate offset from mouse to top-left of container
        startX = e.clientX - rect.left;
        startY = e.clientY - rect.top;

        // Switch to top/left positioning for drag
        container.style.bottom = 'auto';
        container.style.right = 'auto';
        container.style.left = rect.left + 'px';
        container.style.top = rect.top + 'px';

        container.style.cursor = 'grabbing';
        img.style.animation = 'none'; // Pause float

        // Global listeners for smooth drag even if mouse leaves window
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);

        e.preventDefault(); // Prevent text selection
    });

    function onMouseMove(e) {
        if (!isDragging) return;

        const x = e.clientX - startX;
        const y = e.clientY - startY;

        container.style.left = x + 'px';
        container.style.top = y + 'px';

        // Physics: Calculate velocity for rotation
        velocityX = e.clientX - lastMouseX;
        lastMouseX = e.clientX;

        // Clamp rotation
        const rotation = Math.max(-20, Math.min(20, velocityX * 1.5));
        img.style.transform = `rotate(${rotation}deg)`;
    }

    function onMouseUp(e) {
        isDragging = false;
        container.style.cursor = 'grab';

        // Reset rotation and restart float
        img.style.transform = 'rotate(0deg)';
        setTimeout(() => {
            img.style.animation = 'mascotFloat 3s ease-in-out infinite';
        }, 300);

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    }

    // 5. Content Logic (Click)
    container.addEventListener('click', (e) => {
        // If it was a drag (held for > 200ms), ignore click
        if (Date.now() - dragStartTime > 200) return;
        if (e.target.id === 'mascot-buddy-close') return;
        if (e.target.id === 'mascot-buddy-more') return;

        showRandomMessage();
    });

    function showRandomMessage() {
        // Get ONLY Dynamic Content from live sources
        chrome.storage.local.get(['dynamicContent', 'seenMessages'], (result) => {
            let dynamic = result.dynamicContent || [];
            let seen = result.seenMessages || [];

            // If no dynamic content yet, show a loading message
            if (dynamic.length === 0) {
                const textEl = document.getElementById('mascot-buddy-text');
                const moreEl = document.getElementById('mascot-buddy-more');

                textEl.textContent = "🔄 Fetching fresh tech news... Check back in a moment!";
                moreEl.style.display = 'none';
                bubble.classList.add('visible');

                // Auto-hide after 5 seconds
                if (bubbleTimeout) clearTimeout(bubbleTimeout);
                bubbleTimeout = setTimeout(() => {
                    bubble.classList.remove('visible');
                    bubbleTimeout = null;
                }, 5000);
                return;
            }

            // Filter out seen messages
            let available = dynamic.filter(item => {
                const text = typeof item === 'object' ? item.text : item;
                return !seen.includes(text);
            });

            // Reset if all messages have been seen
            if (available.length === 0) {
                available = dynamic;
                seen = [];
            }

            // Pick random from available
            const item = available[Math.floor(Math.random() * available.length)];

            // Extract Data
            let msgText = "";
            let msgUrl = null;

            if (typeof item === 'object') {
                msgText = item.text;
                msgUrl = item.url;
            } else {
                msgText = item;
            }

            // Update UI
            const textEl = document.getElementById('mascot-buddy-text');
            const moreEl = document.getElementById('mascot-buddy-more');

            textEl.textContent = msgText;

            if (msgUrl) {
                moreEl.href = msgUrl;
                moreEl.style.display = 'inline-block';
            } else {
                moreEl.style.display = 'none';
            }

            bubble.classList.add('visible');

            // Save to storage (store just the text to track 'seen')
            seen.push(msgText);
            chrome.storage.local.set({ seenMessages: seen });

            // Clear existing timeout to prevent early closing
            if (bubbleTimeout) {
                clearTimeout(bubbleTimeout);
            }

            // Auto-hide after 30 seconds
            bubbleTimeout = setTimeout(() => {
                bubble.classList.remove('visible');
                bubbleTimeout = null;
            }, 30000);
        });
    }

    // 6. Close Bubble
    document.getElementById('mascot-buddy-close').addEventListener('click', (e) => {
        e.stopPropagation();
        bubble.classList.remove('visible');
        if (bubbleTimeout) {
            clearTimeout(bubbleTimeout);
            bubbleTimeout = null;
        }
    });

    // 7. Toggle Listener
    chrome.runtime.onMessage.addListener((request) => {
        if (request.action === 'toggle') {
            container.style.display = request.enabled ? 'block' : 'none';
        }
    });

    // Check initial state
    chrome.storage.local.get(['mascotEnabled'], (result) => {
        if (result.mascotEnabled === false) {
            container.style.display = 'none';
        }
    });

})();
