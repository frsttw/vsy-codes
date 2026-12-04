const GROUP_MODE = Object.freeze({
  EXCLUSIVE: 'exclusive',
  MULTIPLE: 'multiple',
});

const CLEAR_SELECTION = '__clear__';
const MAX_GROUPS = 5;
const MAX_ROLES_PER_GROUP = 24;

function normalizeIds(values) {
  return values.map((value) => String(value ?? '').trim()).filter(Boolean);
}

function createRoleGroup({ id, name, mode, roles }) {
  const normalizedId = String(id ?? '').trim();
  const normalizedName = String(name ?? '').trim().replace(/\s+/g, ' ');

  if (!normalizedId || normalizedName.length < 2 || normalizedName.length > 50) {
    throw new Error('The group must have an identifier and a name between 2 and 50 characters.');
  }
  if (!Object.values(GROUP_MODE).includes(mode)) {
    throw new Error('The group mode is invalid.');
  }

  if (!Array.isArray(roles)) {
    throw new Error('Group roles must be an array.');
  }

  const uniqueRoles = new Map();
  for (const role of roles) {
    const roleId = String(role?.id ?? '').trim();
    const roleName = String(role?.name ?? '').trim();
    if (roleId && roleName) uniqueRoles.set(roleId, { id: roleId, name: roleName });
  }

  if (uniqueRoles.size < 2 || uniqueRoles.size > MAX_ROLES_PER_GROUP) {
    throw new Error(`The group must have between 2 and ${MAX_ROLES_PER_GROUP} valid roles.`);
  }

  return { id: normalizedId, name: normalizedName, mode, roles: [...uniqueRoles.values()] };
}

function createRolePanel({ description, groups }) {
  const normalizedDescription = String(description ?? '').trim();
  if (!Array.isArray(groups) || groups.length < 1 || groups.length > MAX_GROUPS) {
    throw new Error(`The panel must have between 1 and ${MAX_GROUPS} groups.`);
  }
  if (new Set(groups.map((group) => group?.id)).size !== groups.length) {
    throw new Error('Panel groups must have unique identifiers.');
  }
  if (normalizedDescription.length > 1_000) {
    throw new Error('The panel description must be at most 1,000 characters.');
  }

  return { description: normalizedDescription, groups: groups.map((group) => ({ ...group, roles: [...group.roles] })) };
}

function planRoleSelection(currentRoleIds, group, selectedValues) {
  if (!group || !Object.values(GROUP_MODE).includes(group.mode) || !Array.isArray(group.roles)) {
    throw new Error('The provided group is invalid.');
  }
  if (!Array.isArray(currentRoleIds) || !Array.isArray(selectedValues)) {
    throw new Error('Current and selected roles must be arrays.');
  }

  const current = new Set(normalizeIds(currentRoleIds));
  const groupRoleIds = [...new Set(normalizeIds(group.roles.map((role) => role?.id)))];
  const normalizedSelection = normalizeIds(selectedValues);
  const selected = [...new Set(normalizedSelection)].filter((value) => groupRoleIds.includes(value));

  if (group.mode === GROUP_MODE.EXCLUSIVE) {
    const roleId = selected[0];
    if (!roleId) return { add: [], remove: [], alreadyOwned: [] };

    const conflictingRoleIds = groupRoleIds.filter((id) => id !== roleId && current.has(id));
    if (current.has(roleId)) {
      return { add: [], remove: conflictingRoleIds, alreadyOwned: [roleId] };
    }

    return {
      add: [roleId],
      remove: conflictingRoleIds,
      alreadyOwned: [],
    };
  }

  if (normalizedSelection.includes(CLEAR_SELECTION)) {
    return { add: [], remove: groupRoleIds.filter((id) => current.has(id)), alreadyOwned: [] };
  }

  return {
    add: selected.filter((id) => !current.has(id)),
    remove: selected.filter((id) => current.has(id)),
    alreadyOwned: [],
  };
}

module.exports = {
  CLEAR_SELECTION,
  GROUP_MODE,
  MAX_GROUPS,
  MAX_ROLES_PER_GROUP,
  createRoleGroup,
  createRolePanel,
  planRoleSelection,
};
