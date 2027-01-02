// Checks the migration pipeline that upgrades older .dxh files step by step.
import { migrateToCurrent, type Migration } from './migrations';

describe('migrateToCurrent', () => {
  it('leaves a current file unchanged', () => {
    const document = { formatVersion: 12, name: 'Poster' };
    expect(migrateToCurrent(document)).toEqual({ ok: true, document, migratedFrom: null });
  });

  it('runs each migration in order and sets the new version', () => {
    const renameTitle: Migration = ({ title, ...rest }) => ({ ...rest, name: title });
    const addPages: Migration = (document) => ({ ...document, pages: [] });
    const result = migrateToCurrent(
      { formatVersion: 1, title: 'Old' },
      { 1: renameTitle, 2: addPages },
      3,
    );
    expect(result).toEqual({
      ok: true,
      document: { formatVersion: 3, name: 'Old', pages: [] },
      migratedFrom: 1,
    });
  });

  it('opens a version 10 file unchanged apart from the version', () => {
    const document = { formatVersion: 10, name: 'Poster', nodes: {} };
    expect(migrateToCurrent(document)).toEqual({
      ok: true,
      document: { ...document, formatVersion: 12 },
      migratedFrom: 10,
    });
  });

  it('opens a version 11 file unchanged apart from the version', () => {
    const document = { formatVersion: 11, type: 'design', name: 'Poster', nodes: {} };
    expect(migrateToCurrent(document)).toEqual({
      ok: true,
      document: { ...document, formatVersion: 12 },
      migratedFrom: 11,
    });
  });

  it('refuses files from a newer version', () => {
    expect(migrateToCurrent({ formatVersion: 13 })).toMatchObject({
      ok: false,
      reason: 'newer-version',
    });
  });

  it('refuses a missing or invalid version', () => {
    expect(migrateToCurrent({})).toMatchObject({ ok: false, reason: 'unknown-version' });
    expect(migrateToCurrent({ formatVersion: 'one' })).toMatchObject({
      ok: false,
      reason: 'unknown-version',
    });
  });
});
