import type { PlaybookDefinition } from './types.js';

const video: PlaybookDefinition = {
  id: 'video',
  label: 'Video',
  description: 'A video deliverable with format, script, footage and licensing decisions.',
  signals: [
    { phrase: /\b(?:video|reel|animation)\b/iu, weight: 3, label: 'video' },
    { phrase: /\b(?:aspect|frame|duration|subtitle|voiceover|music)\b/iu, weight: 1, label: 'video detail' },
  ],
  decisions: [
    { id: 'video_duration', label: 'Video duration', weight: 9, detector: /\b(?:seconds?|minutes?|duration|long)\b/iu, questionTemplate: 'What exact duration should the finished video have?', checklistLabel: 'Confirm with client: Video duration' },
    { id: 'video_format', label: 'Format and aspect ratio', weight: 9, detector: /\b(?:16:9|9:16|1:1|4:3|format|aspect|platform)\b/iu, questionTemplate: 'Which format, aspect ratio and export sizes are required?', checklistLabel: 'Confirm with client: Format and aspect ratio' },
    { id: 'script_voiceover', label: 'Script and voiceover', weight: 8, detector: /\b(?:script|voiceover|narration|speakers?)\b/iu, questionTemplate: 'Who writes the script and provides or selects the voiceover?', checklistLabel: 'Confirm with client: Script and voiceover' },
    { id: 'music_license', label: 'Music licensing', weight: 7, detector: /\b(?:music|licensed|license|royalty)\b/iu, questionTemplate: 'Who supplies licensed music and must it be cleared for specific channels?', checklistLabel: 'Confirm with client: Music licensing' },
    { id: 'footage', label: 'Footage source', weight: 8, detector: /\b(?:footage|shoot|filming|provided|stock)\b/iu, questionTemplate: 'Will you provide footage, or should I source or shoot it?', checklistLabel: 'Confirm with client: Footage source' },
    { id: 'subtitles', label: 'Subtitles', weight: 6, detector: /\b(?:subtitle|caption|closed\s+caption)\b/iu, questionTemplate: 'Which languages need subtitles or captions?', checklistLabel: 'Confirm with client: Subtitles and languages' },
  ],
};

export default video;
