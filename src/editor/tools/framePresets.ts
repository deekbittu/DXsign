// Frame size presets, named by size only (no device or brand names), grouped by use.
export type PresetGroup = 'phone' | 'tablet' | 'desktop' | 'paper' | 'social';

export interface FramePreset {
  readonly group: PresetGroup;
  /** Extra label for sizes that have a common name, such as "A4". */
  readonly label?: string;
  readonly width: number;
  readonly height: number;
}

export const FRAME_PRESETS: readonly FramePreset[] = [
  { group: 'phone', width: 360, height: 800 },
  { group: 'phone', width: 390, height: 844 },
  { group: 'phone', width: 393, height: 852 },
  { group: 'phone', width: 430, height: 932 },
  { group: 'tablet', width: 768, height: 1024 },
  { group: 'tablet', width: 834, height: 1194 },
  { group: 'tablet', width: 1024, height: 1366 },
  { group: 'desktop', width: 1280, height: 832 },
  { group: 'desktop', width: 1440, height: 1024 },
  { group: 'desktop', width: 1920, height: 1080 },
  { group: 'paper', label: 'A4', width: 595, height: 842 },
  { group: 'paper', label: 'Letter', width: 612, height: 792 },
  { group: 'social', label: 'Square', width: 1080, height: 1080 },
  { group: 'social', label: 'Portrait', width: 1080, height: 1350 },
  { group: 'social', label: 'Story', width: 1080, height: 1920 },
];

export const PRESET_GROUPS: readonly PresetGroup[] = [
  'phone',
  'tablet',
  'desktop',
  'paper',
  'social',
];
