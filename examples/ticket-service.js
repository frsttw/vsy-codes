class TicketService {
  constructor({ now = () => new Date().toISOString() } = {}) {
    if (typeof now !== 'function') throw new Error('The clock must be a function.');
    this.tickets = new Map();
    this.openTicketByRequester = new Map();
    this.nextId = 1;
    this.now = now;
  }

  open({ requesterId, subject, category }) {
    if (!requesterId || !subject?.trim() || !category?.trim()) {
      throw new Error('Requester, subject, and category are required.');
    }

    const currentTicketId = this.openTicketByRequester.get(requesterId);
    if (currentTicketId) {
      throw new Error('An open ticket already exists for this requester.');
    }

    const ticket = {
      id: `T-${String(this.nextId++).padStart(4, '0')}`,
      requesterId,
      subject: subject.trim(),
      category: category.trim(),
      status: 'open',
      assignedTo: null,
      openedAt: this.now(),
      closedAt: null,
      closureReason: null,
    };

    this.tickets.set(ticket.id, ticket);
    this.openTicketByRequester.set(requesterId, ticket.id);
    return { ...ticket };
  }

  assign(ticketId, agentId) {
    const ticket = this.getOpenTicket(ticketId);

    if (!agentId) {
      throw new Error('The ticket assignee is required.');
    }

    ticket.assignedTo = agentId;
    return { ...ticket };
  }

  close(ticketId, { closedBy, reason }) {
    const ticket = this.getOpenTicket(ticketId);

    if (!closedBy || !reason?.trim()) {
      throw new Error('The closer and reason are required.');
    }

    ticket.status = 'closed';
    ticket.closedAt = this.now();
    ticket.closedBy = closedBy;
    ticket.closureReason = reason.trim();
    this.openTicketByRequester.delete(ticket.requesterId);
    return { ...ticket };
  }

  list({ status } = {}) {
    return [...this.tickets.values()]
      .filter((ticket) => !status || ticket.status === status)
      .map((ticket) => ({ ...ticket }));
  }

  get(ticketId) {
    const ticket = this.tickets.get(ticketId);

    if (!ticket) {
      throw new Error('Ticket not found.');
    }

    return { ...ticket };
  }

  getOpenTicket(ticketId) {
    const ticket = this.tickets.get(ticketId);

    if (!ticket) {
      throw new Error('Ticket not found.');
    }

    if (ticket.status !== 'open') {
      throw new Error('This ticket is already closed.');
    }

    return ticket;
  }
}

module.exports = { TicketService };
