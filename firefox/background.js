const open = () => chrome.tabs.create({ url: 'dashboard.html' });
chrome.action.onClicked.addListener(open);
chrome.runtime.onMessage.addListener(m => { if (m === 'dashboard') open(); });
