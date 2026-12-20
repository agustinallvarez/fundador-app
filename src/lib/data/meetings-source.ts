import type { Tokens } from "../meetings/providers";
import type { CalendarAccount, CalendarConnection, Meeting, NewMeetingInput } from "../meetings/types";

/** Meetings module: propose times, answer, set, cancel; connected calendars; personal feed. */
export interface MeetingsSource {
  meetings(ideaId: string): Promise<Meeting[]>;
  meeting(id: string): Promise<Meeting | null>;
  /** one option = set right away */
  createMeeting(input: NewMeetingInput): Promise<{ id: string; confirmed: boolean; warning?: string | null }>;
  /** confirmed = this answer completed the poll and a time was set */
  answerMeeting(id: string, optionIds: string[]): Promise<{ confirmed: boolean; warning?: string | null }>;
  confirmMeeting(id: string, optionId: string): Promise<{ ok: boolean; warning?: string | null }>;
  cancelMeeting(id: string): Promise<void>;

  calendarConnections(): Promise<CalendarConnection[]>;
  saveCalendarConnection(account: CalendarAccount, tokens: Tokens): Promise<void>;
  disconnectCalendar(account: CalendarAccount): Promise<void>;
  /** the viewer's secret feed token (made on first use) */
  calendarFeedToken(): Promise<string>;
  /** public feed route: every meeting of the feed owner's teams, or null for an unknown token */
  feedMeetings(token: string): Promise<(Meeting & { projectTitle: string; slug: string })[] | null>;
}
