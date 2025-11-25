// Background Service Worker for Fetching Dynamic Content

const ALARM_NAME = "fetchDynamicContent";
const SOURCES = {
    // Tech (40% - Moderate Limits)
    verge: "https://www.theverge.com/rss/index.xml",
    techcrunch: "https://techcrunch.com/feed/",
    wired: "https://www.wired.com/feed/rss",
    redditTech: "https://www.reddit.com/r/technology/top.json?limit=6",
    redditGadgets: "https://www.reddit.com/r/gadgets/top.json?limit=5",
    redditAI: "https://www.reddit.com/r/artificial/top.json?limit=5",
    redditProgramming: "https://www.reddit.com/r/programming/top.json?limit=3",

    // Entertainment (20% - Netflix & Gaming Only)
    redditNetflix: "https://www.reddit.com/r/netflix/top.json?limit=8",
    redditGaming: "https://www.reddit.com/r/gaming/top.json?limit=8",
    redditEntertainment: "https://www.reddit.com/r/entertainment/top.json?limit=4",

    // General News (20%)
    bbc: "https://feeds.bbci.co.uk/news/world/rss.xml",
    cnn: "http://rss.cnn.com/rss/edition.rss",
    redditWorld: "https://www.reddit.com/r/worldnews/top.json?limit=5",

    // Anime & Manga (20%)
    redditAnime: "https://www.reddit.com/r/anime/top.json?limit=8",
    redditManga: "https://www.reddit.com/r/manga/top.json?limit=6",
    redditAnimeSuggestions: "https://www.reddit.com/r/Animesuggest/top.json?limit=4",
    redditOnepiece: "https://www.reddit.com/r/OnePiece/top.json?limit=3"
};

// Initialize alarm on install
chrome.runtime.onInstalled.addListener(() => {
    console.log("Mascot: Background Worker Installed");
    chrome.alarms.create(ALARM_NAME, {
        periodInMinutes: 5  // Fetch fresh content every 5 minutes
    });
    fetchContent(); // Initial fetch
});

// Listen for alarm
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
        fetchContent();
    }
});

async function fetchContent() {
    console.log("Mascot: Fetching dynamic content...");
    let newContent = [];

    try {
        // 1. Fetch RSS Feeds (Tech + News)
        const rssPromises = [
            fetchRSS(SOURCES.verge, "The Verge"),
            fetchRSS(SOURCES.techcrunch, "TechCrunch"),
            fetchRSS(SOURCES.wired, "Wired"),
            fetchRSS(SOURCES.bbc, "BBC News"),
            fetchRSS(SOURCES.cnn, "CNN")
        ];

        // 2. Fetch Reddit JSON (Balanced Mix: 40% Tech, 20% Entertainment, 20% News, 20% Anime/Manga)
        const redditPromises = [
            // Tech (40%)
            fetchReddit(SOURCES.redditTech, "💻 Tech"),
            fetchReddit(SOURCES.redditGadgets, "📱 Gadgets"),
            fetchReddit(SOURCES.redditAI, "🤖 AI"),
            fetchReddit(SOURCES.redditProgramming, "⌨️ Code"),

            // Entertainment (20% - Netflix & Gaming)
            fetchReddit(SOURCES.redditNetflix, "📺 Netflix"),
            fetchReddit(SOURCES.redditGaming, "🎮 Gaming"),
            fetchReddit(SOURCES.redditEntertainment, "🎭 Entertainment"),

            // General News (20%)
            fetchReddit(SOURCES.redditWorld, "🌍 World"),

            // Anime & Manga (20%)
            fetchReddit(SOURCES.redditAnime, "🎌 Anime"),
            fetchReddit(SOURCES.redditManga, "📖 Manga"),
            fetchReddit(SOURCES.redditAnimeSuggestions, "✨ Anime Recs"),
            fetchReddit(SOURCES.redditOnepiece, "🏴‍☠️ One Piece")
        ];

        const results = await Promise.allSettled([...rssPromises, ...redditPromises]);

        results.forEach(result => {
            if (result.status === "fulfilled") {
                newContent = newContent.concat(result.value);
            } else {
                console.error("Mascot: Fetch failed", result.reason);
            }
        });

        if (newContent.length > 0) {
            updateStorage(newContent);
        }

    } catch (error) {
        console.error("Mascot: Global fetch error", error);
    }
}

async function fetchRSS(url, category) {
    try {
        const response = await fetch(url);
        const text = await response.text();

        // Simple XML parsing using Regex
        const items = [];
        const itemRegex = /<item>([\s\S]*?)<\/item>/g;
        const titleRegex = /<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/;
        const linkRegex = /<link>(.*?)<\/link>/;
        const descRegex = /<description><!\[CDATA\[(.*?)\]\]><\/description>|<description>(.*?)<\/description>/;

        let match;
        while ((match = itemRegex.exec(text)) !== null) {
            const itemContent = match[1];
            const titleMatch = titleRegex.exec(itemContent);
            const linkMatch = linkRegex.exec(itemContent);
            const descMatch = descRegex.exec(itemContent);

            if (titleMatch && linkMatch) {
                let title = titleMatch[1] || titleMatch[2];
                let link = linkMatch[1];
                let desc = descMatch ? (descMatch[1] || descMatch[2]) : "";

                if (title && link) {
                    title = decodeHTMLEntities(title.trim());

                    // Clean description (remove HTML tags if any)
                    if (desc) {
                        desc = decodeHTMLEntities(desc.trim()).replace(/<[^>]*>?/gm, '');
                        if (desc.length > 100) desc = desc.substring(0, 100) + "...";
                        title = `${title}. ${desc}`;
                    }

                    items.push({
                        text: `[${category}] ${title}`,
                        url: link.trim()
                    });
                }
            }
        }
        return items.slice(0, 5); // Limit to top 5 per source
    } catch (e) {
        console.error(`Mascot: Error fetching RSS from ${url}`, e);
        return [];
    }
}

async function fetchReddit(url, category) {
    try {
        const response = await fetch(url);
        const data = await response.json();
        return data.data.children.map(child => {
            return {
                text: `[${category}] ${child.data.title}`,
                url: `https://www.reddit.com${child.data.permalink}`
            };
        });
    } catch (e) {
        console.error(`Mascot: Error fetching Reddit from ${url}`, e);
        return [];
    }
}

function updateStorage(newItems) {
    chrome.storage.local.get(['dynamicContent'], (result) => {
        let current = result.dynamicContent || [];

        // Merge: Filter out duplicates based on URL or Text
        const itemMap = new Map();

        // Add existing items
        current.forEach(item => {
            const key = item.url || item.text || item;
            if (typeof item === 'string') {
                itemMap.set(item, { text: item, url: null });
            } else {
                itemMap.set(key, item);
            }
        });

        // Add new items (overwriting duplicates with fresh data)
        newItems.forEach(item => {
            itemMap.set(item.url, item);
        });

        const combined = Array.from(itemMap.values());

        // Keep list size manageable (max 150 items)
        const trimmed = combined.slice(-150);

        chrome.storage.local.set({ dynamicContent: trimmed }, () => {
            console.log(`Mascot: Updated storage with ${trimmed.length} items.`);
        });
    });
}

function decodeHTMLEntities(text) {
    return text.replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}
