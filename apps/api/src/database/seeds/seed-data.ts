import { DEFAULT_AVATAR } from '../../users/constants/avatar.constant';

export interface SeedUser {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  location: string;
}

export interface SeedMessage {
  senderUsername: string;
  content: string;
  minutesAgo: number;
}

export interface SeedDirectConversation {
  participants: [string, string];
  messages: SeedMessage[];
}

export interface SeedMessageUpdate {
  from: string;
  to: string;
}

export const DEMO_PASSWORD = 'password123';

export const seedUsers: SeedUser[] = [
  {
    email: 'ada@example.com',
    username: 'ada',
    displayName: 'Ada Lovelace',
    bio: 'Mathematician and writer who enjoys solving problems and sharing ideas.',
    avatar: DEFAULT_AVATAR,
    location: 'London, United Kingdom',
  },
  {
    email: 'grace@example.com',
    username: 'grace',
    displayName: 'Grace Hopper',
    bio: 'Teacher and lifelong learner who loves making complex ideas simple.',
    avatar: DEFAULT_AVATAR,
    location: 'New York, United States',
  },
  {
    email: 'alan@example.com',
    username: 'alan',
    displayName: 'Alan Turing',
    bio: 'Mathematician and puzzle lover with a curious mind.',
    avatar: DEFAULT_AVATAR,
    location: 'London, United Kingdom',
  },
  {
    email: 'katherine@example.com',
    username: 'katherine',
    displayName: 'Katherine Johnson',
    bio: 'Mathematician who loves numbers, space and helping others.',
    avatar: DEFAULT_AVATAR,
    location: 'White Sulphur Springs, United States',
  },
];

export const seedMessages: SeedMessage[] = [
  {
    senderUsername: 'ada',
    content: 'Welcome to NextChat! 👋',
    minutesAgo: 60,
  },
  {
    senderUsername: 'grace',
    content: 'Great to see everyone here!',
    minutesAgo: 48,
  },
  {
    senderUsername: 'alan',
    content: 'Your messages are saved, so you can catch up any time.',
    minutesAgo: 30,
  },
  {
    senderUsername: 'katherine',
    content: 'You can now add a bio and location to your profile. ✨',
    minutesAgo: 12,
  },
  {
    senderUsername: 'ada',
    content: 'Update your profile and tell us a little about yourself.',
    minutesAgo: 3,
  },
];

export const seedDirectConversations: SeedDirectConversation[] = [
  {
    participants: ['ada', 'grace'],
    messages: [
      {
        senderUsername: 'grace',
        content: 'Hi Ada! Are you free to review the new ideas?',
        minutesAgo: 90,
      },
      {
        senderUsername: 'ada',
        content: 'Yes, send them over when you are ready.',
        minutesAgo: 85,
      },
      {
        senderUsername: 'grace',
        content: 'Perfect — I will share them this afternoon.',
        minutesAgo: 80,
      },
    ],
  },
  {
    participants: ['ada', 'alan'],
    messages: [
      {
        senderUsername: 'alan',
        content: 'That puzzle was trickier than it looked.',
        minutesAgo: 150,
      },
      {
        senderUsername: 'ada',
        content: 'It was! I think we found the right answer in the end.',
        minutesAgo: 145,
      },
    ],
  },
  {
    participants: ['grace', 'katherine'],
    messages: [
      {
        senderUsername: 'katherine',
        content: 'The numbers look good on my side.',
        minutesAgo: 200,
      },
      {
        senderUsername: 'grace',
        content: 'Great, thank you for checking.',
        minutesAgo: 195,
      },
    ],
  },
];

/** Replaces demo messages created by older versions of the seed script. */
export const legacySeedMessageUpdates: SeedMessageUpdate[] = [
  {
    from: 'The minimal version is up — NestJS, Next.js and SQLite.',
    to: 'Great to see everyone here!',
  },
  {
    from: 'Messages are saved and delivered in realtime.',
    to: 'Your messages are saved, so you can catch up any time.',
  },
  {
    from: 'Profiles now include bios, locations and a default avatar. ✨',
    to: 'You can now add a bio and location to your profile. ✨',
  },
  {
    from: 'Try updating your profile from the Swagger docs at /api/docs.',
    to: 'Update your profile and tell us a little about yourself.',
  },
];
