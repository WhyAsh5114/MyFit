import { m } from '#lib/paraglide/messages.js';
import BlocksIcon from '@lucide/svelte/icons/blocks';
import SettingsIcon from '@lucide/svelte/icons/settings';
import CodeXmlIcon from '@lucide/svelte/icons/code-xml';
import LockIcon from '@lucide/svelte/icons/lock';
import HeartHandshakeIcon from '@lucide/svelte/icons/heart-handshake';
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import AppleIcon from '@lucide/svelte/icons/apple';
import BotMessageSquareIcon from '@lucide/svelte/icons/bot-message-square';
import GithubIcon from '#lib/icons/github-icon.svelte';

export const sidebarLinks = [
	{
		title: m['sidebar.application'](),
		items: [
			{
				title: m['nav.dashboard'](),
				url: 'dashboard',
				icon: BlocksIcon
			},
			{
				title: m['nav.chat'](),
				url: 'chat',
				icon: BotMessageSquareIcon
			},
			{
				title: m['nav.foodDiary'](),
				url: 'food-diary',
				icon: AppleIcon
			},
			{
				title: m['nav.settings'](),
				url: 'settings',
				icon: SettingsIcon
			},
			{
				title: m['nav.docs'](),
				url: 'docs',
				icon: BookOpenIcon
			}
		]
	},
	{
		title: m['sidebar.legal'](),
		items: [
			{
				title: m['legal.privacyPolicy'](),
				url: 'privacy-policy',
				icon: LockIcon
			},
			{
				title: m['legal.termsOfService'](),
				url: 'terms-of-service',
				icon: HeartHandshakeIcon
			}
		]
	},
	{
		title: m['sidebar.external'](),
		items: [
			{
				title: m['nav.github'](),
				url: 'https://github.com/WhyAsh5114/MyFit',
				icon: GithubIcon
			},
			{
				title: m['nav.developerSite'](),
				url: 'https://whyash5114.com',
				icon: CodeXmlIcon
			}
		]
	}
] as const;

type ExternalLink = (typeof sidebarLinks)[2]['items'][number]['url'];

export function isExternalLink(url: string): url is ExternalLink {
	return url.startsWith('http://') || url.startsWith('https://');
}
