import { Capacitor } from '@capacitor/core';

/** The phone's health app. A brand name, so it isn't translated. */
export const healthAppName = () =>
	Capacitor.getPlatform() === 'ios' ? 'Apple Health' : 'Health Connect';
