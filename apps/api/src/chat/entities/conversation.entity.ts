import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ConversationParticipant } from './conversation-participant.entity';

export type ConversationKind = 'global' | 'direct';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, default: 'direct' })
  type: ConversationKind;

  /** Sorted user ids for direct conversations, used to avoid duplicates. */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80, nullable: true })
  directKey: string | null;

  @Column({ type: 'varchar', length: 120, default: '' })
  title: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;

  @OneToMany(() => ConversationParticipant, (participant) => participant.conversation)
  participants: ConversationParticipant[];
}
