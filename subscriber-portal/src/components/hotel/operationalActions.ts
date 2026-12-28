/** Operational shortcuts show real pending work, not placeholders or completed history. */
export function pendingOperationalNotes<T extends { kind: string; status: string; date: string }>(notes: readonly T[], today: string) {
  const pending = notes.filter(note => note.status === 'PENDING');
  const messages = pending.filter(note => note.kind === 'message');
  const followUps = pending.filter(note => note.kind === 'follow_up' || note.kind === 'wake_up');
  return {
    messages,
    followUps,
    dueFollowUp: followUps.find(note => Boolean(note.date) && note.date <= today),
  };
}

export const hasHousekeepingRemark = (remark: unknown): boolean =>
  typeof remark === 'string' && remark.trim().length > 0;

export type OperationalGroup = {
  groupCode: string;
  groupName: string;
  totalRooms: number;
  masterFolio: string;
  contactPerson: string;
};

export function hasOperationalGroup(active: boolean, group: OperationalGroup): boolean {
  return active && Boolean(group.groupCode.trim() || group.groupName.trim());
}

/** Explicitly clear group metadata when the operator removes a reservation from its group. */
export function operationalGroupMetadata(active: boolean, group: OperationalGroup) {
  return {
    is_group_booking: active,
    group_booking_no: active ? group.groupCode : '',
    group_name: active ? group.groupName : '',
    group_total_rooms: active ? group.totalRooms : null,
    group_master_folio: active ? group.masterFolio : '',
    group_contact: active ? group.contactPerson : '',
  };
}
