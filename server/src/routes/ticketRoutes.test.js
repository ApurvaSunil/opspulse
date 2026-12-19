process.env.JWT_SECRET = 'ticket-route-tests-secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');
const User = require('../models/User');
const app = require('../app');

jest.mock('../models/Ticket', () => ({
  findById: jest.fn(),
}));

jest.mock('../models/TicketActivity', () => ({
  create: jest.fn(),
  find: jest.fn(),
}));

jest.mock('../models/User', () => ({}));

const employeeId = '507f1f77bcf86cd799439011';
const anotherEmployeeId = '507f1f77bcf86cd799439012';
const agentId = '507f1f77bcf86cd799439013';
const ticketId = '507f1f77bcf86cd799439014';

const tokenFor = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET);

const ticketWithOwner = (status, ownerId = employeeId) => ({
  _id: ticketId,
  status,
  createdBy: { _id: { toString: () => ownerId } },
  save: jest.fn().mockResolvedValue(undefined),
});

describe('ticket routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns 401 when no token is provided', async () => {
    const response = await request(app).get('/api/tickets');

    expect(response.status).toBe(401);
  });

  test('does not allow an employee to patch ticket status', async () => {
    const response = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenFor(employeeId, 'employee')}`)
      .send({ status: 'in_progress' });

    expect(response.status).toBe(403);
    expect(Ticket.findById).not.toHaveBeenCalled();
  });

  test('requires resolution notes when an agent resolves a ticket', async () => {
    Ticket.findById.mockResolvedValue(ticketWithOwner('in_progress'));

    const response = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenFor(agentId, 'agent')}`)
      .send({ status: 'resolved' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/resolution notes are required/i);
    expect(Ticket.findById.mock.results[0].value).toBeDefined();
    expect(TicketActivity.create).not.toHaveBeenCalled();
  });

  test('rejects an invalid open to resolved transition', async () => {
    Ticket.findById.mockResolvedValue(ticketWithOwner('open'));

    const response = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenFor(agentId, 'agent')}`)
      .send({ status: 'resolved', resolutionNotes: 'Completed' });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/cannot change status from open to resolved/i);
    expect(TicketActivity.create).not.toHaveBeenCalled();
  });

  test('does not allow an employee to view another employee ticket', async () => {
    const ticket = ticketWithOwner('open', anotherEmployeeId);
    Ticket.findById.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      then: (resolve, reject) => Promise.resolve(ticket).then(resolve, reject),
    });

    const response = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${tokenFor(employeeId, 'employee')}`);

    expect(response.status).toBe(403);
    expect(TicketActivity.find).not.toHaveBeenCalled();
  });

  test('moves an open ticket to in_progress and records activity', async () => {
    const ticket = ticketWithOwner('open');
    Ticket.findById.mockResolvedValue(ticket);
    TicketActivity.create.mockResolvedValue({});

    const response = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenFor(agentId, 'agent')}`)
      .send({ status: 'in_progress' });

    expect(response.status).toBe(200);
    expect(ticket.status).toBe('in_progress');
    expect(ticket.assignedTo).toBe(agentId);
    expect(ticket.save).toHaveBeenCalledTimes(1);
    expect(TicketActivity.create).toHaveBeenCalledWith({
      ticket: ticketId,
      actor: agentId,
      action: 'status_changed',
      fromStatus: 'open',
      toStatus: 'in_progress',
      note: '',
    });
  });
});
