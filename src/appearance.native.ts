import { Appearance } from 'react-native';
// Stylesheets are built at launch. Reopening picks up the latest device preference.
export const dark = Appearance.getColorScheme() === 'dark';
