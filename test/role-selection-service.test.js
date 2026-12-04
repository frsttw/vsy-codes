const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CLEAR_SELECTION,
  GROUP_MODE,
  createRolePanel,
  createRoleGroup,
  planRoleSelection,
} = require('../examples/role-selection-service');

const roles = [
  { id: 'adult', name: 'Adult' },
  { id: 'minor', name: 'Minor' },
];

test('creates normalized groups without duplicate roles', () => {
  const group = createRoleGroup({
    id: ' age ',
    name: ' Age   range ',
    mode: GROUP_MODE.EXCLUSIVE,
    roles: [...roles, roles[0]],
  });

  assert.equal(group.id, 'age');
  assert.equal(group.name, 'Age range');
  assert.deepEqual(group.roles, roles);
});

test('exclusive groups switch only roles from their own group', () => {
  const group = createRoleGroup({ id: 'age', name: 'Age range', mode: GROUP_MODE.EXCLUSIVE, roles });

  assert.deepEqual(planRoleSelection(['minor', 'subscriber'], group, ['adult']), {
    add: ['adult'],
    remove: ['minor'],
    alreadyOwned: [],
  });
});

test('exclusive groups preserve the selected role and remove conflicts', () => {
  const group = createRoleGroup({ id: 'age', name: 'Age range', mode: GROUP_MODE.EXCLUSIVE, roles });

  assert.deepEqual(planRoleSelection(['adult'], group, ['adult']), {
    add: [],
    remove: [],
    alreadyOwned: ['adult'],
  });
  assert.deepEqual(planRoleSelection(['adult', 'minor'], group, ['adult']), {
    add: [],
    remove: ['minor'],
    alreadyOwned: ['adult'],
  });
});

test('multiple groups toggle choices and allow clearing the group', () => {
  const group = createRoleGroup({ id: 'topics', name: 'Interests', mode: GROUP_MODE.MULTIPLE, roles });

  assert.deepEqual(planRoleSelection(['adult'], group, ['adult', 'minor']), {
    add: ['minor'],
    remove: ['adult'],
    alreadyOwned: [],
  });
  assert.deepEqual(planRoleSelection(['adult', 'minor'], group, [CLEAR_SELECTION]), {
    add: [],
    remove: ['adult', 'minor'],
    alreadyOwned: [],
  });
});

test('rejects incomplete groups or unknown mode', () => {
  assert.throws(
    () => createRoleGroup({ id: 'age', name: 'A', mode: GROUP_MODE.EXCLUSIVE, roles }),
    /group must have/i,
  );
  assert.throws(
    () => createRoleGroup({ id: 'age', name: 'Age range', mode: 'other', roles }),
    /group mode/i,
  );
  assert.throws(
    () => createRoleGroup({ id: 'age', name: 'Age range', mode: GROUP_MODE.EXCLUSIVE, roles: 'adult' }),
    /group roles/i,
  );
});

test('validates panel group limits and identifiers', () => {
  const group = createRoleGroup({ id: 'age', name: 'Age range', mode: GROUP_MODE.EXCLUSIVE, roles });

  assert.deepEqual(createRolePanel({ description: 'Choose an option.', groups: [group] }).groups, [group]);
  assert.throws(
    () => createRolePanel({ groups: Array.from({ length: 6 }, (_, index) => ({ ...group, id: `group-${index}` })) }),
    /between 1 and 5 groups/i,
  );
  assert.throws(() => createRolePanel({ groups: [group, group] }), /unique identifiers/i);
  assert.throws(() => createRolePanel({ description: 'x'.repeat(1_001), groups: [group] }), /1,000 characters/i);
});

test('rejects malformed data when planning a selection', () => {
  const group = createRoleGroup({ id: 'age', name: 'Age range', mode: GROUP_MODE.EXCLUSIVE, roles });

  assert.throws(
    () => planRoleSelection([], { ...group, mode: 'other' }, []),
    /provided group/i,
  );
  assert.throws(() => planRoleSelection('adult', group, ['adult']), /must be arrays/i);
  assert.throws(() => planRoleSelection([], group, 'adult'), /must be arrays/i);
});

test('normalizes identifiers when planning changes', () => {
  const numericRoles = [
    { id: 10, name: 'Photography' },
    { id: 20, name: 'Music' },
  ];
  const group = createRoleGroup({ id: 'topics', name: 'Interests', mode: GROUP_MODE.MULTIPLE, roles: numericRoles });

  assert.deepEqual(planRoleSelection([10], group, [' 10 ', 20, 20]), {
    add: ['20'],
    remove: ['10'],
    alreadyOwned: [],
  });
});
