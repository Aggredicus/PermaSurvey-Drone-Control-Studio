import type { SurveyProject } from './types';

// Release policy, not a user setting. A waiver alone does not authorize this
// software to command aircraft. Changing this boundary requires a reviewed release.
export const operatingPolicy = Object.freeze({
  simultaneousAircraftOperation: false,
  aircraftCommandAuthority: false,
  maximumActiveMissionRecords: 1,
} as const);

export const multiAircraftNotice =
  'Multi-drone operation locked — waiver and separately reviewed software release required.';

export function missionStartBlocker(project: SurveyProject, missionId: string): string | null {
  const target = project.missions.find(mission => mission.mission_id === missionId);
  if (!target) return 'Unknown mission.';
  if (!project.fleet.some(drone => drone.drone_id === target.assigned_drone_id)) {
    return 'Assign a registered aircraft before recording a mission in progress.';
  }
  if (project.missions.some(mission => mission.mission_id !== missionId && mission.status === 'in_progress')) {
    return 'Close the other in-progress mission before starting another. ' + multiAircraftNotice;
  }
  return null;
}

// This guard applies only to manual bookkeeping. It never grants flight authority.
export function assertManualMissionStart(project: SurveyProject, missionId: string): void {
  const blocker = missionStartBlocker(project, missionId);
  if (blocker) throw new Error(blocker);
}
