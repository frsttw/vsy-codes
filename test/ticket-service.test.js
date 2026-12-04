const test = require('node:test');
const assert = require('node:assert/strict');
const { TicketService } = require('../examples/ticket-service');

test('keeps only one open ticket per requester', () => {
  const tickets = new TicketService();
  const ticket = tickets.open({ requesterId: 'ana', subject: 'Question', category: 'Support' });

  tickets.assign(ticket.id, 'agent-1');
  assert.throws(
    () => tickets.open({ requesterId: 'ana', subject: 'Another question', category: 'Support' }),
    /An open ticket already exists/
  );

  tickets.close(ticket.id, { closedBy: 'agent-1', reason: 'Resolved' });
  assert.equal(tickets.list({ status: 'closed' }).length, 1);
});

test('records opening and closing dates using the configured clock', () => {
  const timestamps = ['2026-01-01T10:00:00.000Z', '2026-01-01T10:10:00.000Z'];
  const tickets = new TicketService({ now: () => timestamps.shift() });
  const ticket = tickets.open({ requesterId: 'ana', subject: 'Question', category: 'Support' });
  const closed = tickets.close(ticket.id, { closedBy: 'agent-1', reason: 'Resolved' });

  assert.equal(ticket.openedAt, '2026-01-01T10:00:00.000Z');
  assert.equal(closed.closedAt, '2026-01-01T10:10:00.000Z');
  assert.throws(() => new TicketService({ now: 'invalid' }), /clock/);
});

test('reads closed tickets without exposing the internal record', () => {
  const tickets = new TicketService();
  const ticket = tickets.open({ requesterId: 'ana', subject: 'Question', category: 'Support' });

  tickets.close(ticket.id, { closedBy: 'agent-1', reason: 'Resolved' });
  const result = tickets.get(ticket.id);
  result.status = 'open';

  assert.equal(result.status, 'open');
  assert.equal(tickets.get(ticket.id).status, 'closed');
  assert.throws(() => tickets.get('T-9999'), /Ticket not found/);
});
