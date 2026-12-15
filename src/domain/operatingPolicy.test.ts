import { describe, expect, it } from 'vitest';
import { sampleProject } from '../data/sampleProject';
import { operatingPolicy, missionStartBlocker } from './operatingPolicy';
import { updateMissionStatus } from './missions';

describe('waiver-locked release policy', () => {
  it('ships without simultaneous operation or aircraft command authority', () => {
    expect(operatingPolicy.simultaneousAircraftOperation).toBe(false);
    expect(operatingPolicy.aircraftCommandAuthority).toBe(false);
    expect(operatingPolicy.maximumActiveMissionRecords).toBe(1);
    expect(Object.isFrozen(operatingPolicy)).toBe(true);
  });
  it('allows inventory of two aircraft but only one in-progress mission record', () => {
    const project = structuredClone(sampleProject);
    const [first, second] = project.missions;
    project.fleet.push({ ...project.fleet[0], drone_id: 'second-aircraft' });
    second.assigned_drone_id = 'second-aircraft';
    const active = updateMissionStatus(project, first.mission_id, 'in_progress');
    expect(missionStartBlocker(active, second.mission_id)).not.toBeNull();
    expect(() => updateMissionStatus(active, second.mission_id, 'in_progress')).toThrow();
    expect(active.missions[1].status).toBe(second.status);
    const completed = updateMissionStatus(active, first.mission_id, 'complete');
    expect(updateMissionStatus(completed, second.mission_id, 'in_progress').missions[1].status).toBe('in_progress');
  });
  it('blocks another active record even for the same aircraft and ignores purported unlock settings', () => {
    const project = { ...structuredClone(sampleProject), simultaneousAircraftOperation: true, waiver: 'unverified' };
    const [first, second] = project.missions;
    const active = updateMissionStatus(project, first.mission_id, 'in_progress');
    expect(() => updateMissionStatus(active, second.mission_id, 'in_progress')).toThrow();
    expect(() => updateMissionStatus(project, 'unknown', 'in_progress')).toThrow();
  });
  it('blocks unknown aircraft assignments and lets operators close conflicting legacy records', () => {
    const project = structuredClone(sampleProject);
    project.missions[0].assigned_drone_id = 'missing';
    expect(() => updateMissionStatus(project, project.missions[0].mission_id, 'in_progress')).toThrow();
    project.missions[0].status = 'in_progress';
    project.missions[1].status = 'in_progress';
    expect(updateMissionStatus(project, project.missions[0].mission_id, 'complete').missions[0].status).toBe('complete');
  });
});
