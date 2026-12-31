import {expect, mock, test} from 'bun:test';

const area = (x: number) => ({workArea: {x, y: 0, width: 500, height: 500}});
let displays = [area(0)];
void mock.module('electron', () => ({default: {screen: {getAllDisplays: () => displays}}}));
const {positionIsValid} = await import('../../app/utils/window-utils');

test('positionIsValid() returns true when window is on only screen', () => {
  displays = [area(0)];
  expect(positionIsValid([50, 50])).toBe(true);
});

test('positionIsValid() returns true when window is on second screen', () => {
  displays = [area(0), area(500)];
  expect(positionIsValid([750, 50])).toBe(true);
});

test('positionIsValid() returns false when position isnt valid', () => {
  displays = [area(0)];
  expect(positionIsValid([600, 50])).toBe(false);
});
