# Personal Tech Mascot Extension

A Chrome extension that displays a draggable mascot buddy sharing the latest updates in:
- 💻 **Tech News** (40%) - The Verge, TechCrunch, Wired, Reddit tech communities
- 🎮 **Entertainment** (20%) - Netflix series, Gaming news
- 🌍 **World News** (20%) - BBC, CNN, global updates
- 🎌 **Anime & Manga** (20%) - Latest anime discussions, manga updates, recommendations

## Features

- 🦊 **Draggable Mascot** - Move it anywhere on your screen
- 🔄 **Auto-Refresh** - Fresh content every 5 minutes
- 💬 **Speech Bubbles** - Click the mascot to see updates
- 🔗 **Direct Links** - "Tell me more" button for full articles
- 🎨 **Smooth Animations** - Floating effects and physics-based dragging

## Installation

1. Clone this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked"
5. Select the `MascotTech` folder

## Content Sources

### Tech (40%)
- The Verge RSS
- TechCrunch RSS
- Wired RSS
- r/Technology, r/Gadgets, r/AI, r/Programming

### Entertainment (20%)
- r/Netflix
- r/Gaming
- r/Entertainment

### News (20%)
- BBC World News
- CNN
- r/WorldNews

### Anime & Manga (20%)
- r/Anime
- r/Manga
- r/Animesuggest
- r/OnePiece

## How It Works

1. **Background Worker** - Fetches content from RSS feeds and Reddit every 5 minutes
2. **Content Storage** - Stores up to 150 items in Chrome's local storage
3. **Smart Display** - Shows random content you haven't seen yet
4. **No Repeats** - Tracks seen messages to avoid duplicates

## Files

- `manifest.json` - Extension configuration
- `background.js` - Service worker for fetching content
- `content.js` - Main script for mascot display and interaction
- `styles.css` - Styling and animations
- `popup.html/js` - Extension toggle popup
- `images/` - Mascot and icon images

## Customization

Edit `background.js` to:
- Change refresh frequency (default: 5 minutes)
- Add/remove content sources
- Adjust content ratios

## License

MIT License - Feel free to use and modify!

## Credits

Built with ❤️ for staying updated on tech, entertainment, and anime!
