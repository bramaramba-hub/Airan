export const config = {
    SYSTEM_NAME: 'Airan ERP',
    SYSTEM_LIGHT_COLOR: '#00401F',
    SYSTEM_DARK_COLOR: '#F5FAF5',
    SERVER_URL: '/',
    
    // App configuration
    appName: 'Airan ERP',
    logo: '/logo.jpeg',  // Logo file in the public directory
    
    // LinkedIn OAuth redirect URI
    LINKEDIN_REDIRECT_URI: 'https://erp.airansuite.com/api/admin/linkedin/callback',
    
    // Convert hex colors to RGB for Tailwind CSS
    get SYSTEM_LIGHT_RGB() {
        const hex = this.SYSTEM_LIGHT_COLOR.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return `${r} ${g} ${b}`;
    },
    
    get SYSTEM_DARK_RGB() {
        const hex = this.SYSTEM_DARK_COLOR.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return `${r} ${g} ${b}`;
    }
} 