const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createTicket = async (req, res) => {
  try {
    const { title, description, priority } = req.body;
    const ticket = await Ticket.create({
      title,
      description,
      priority,
      createdBy: req.user.id,
    });
    await TicketActivity.create({
      ticket: ticket._id,
      actor: req.user.id,
      action: 'created',
      fromStatus: null,
      toStatus: 'open',
    });
    res.status(201).json(ticket);
  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTickets = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'employee') filter.createdBy = req.user.id;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.search) {
      filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' };
    }

    const tickets = await Ticket.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');
    res.json(tickets);
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const isOwner = ticket.createdBy._id.toString() === req.user.id;
    if (req.user.role === 'employee' && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: not your ticket' });
    }

    const activity = await TicketActivity.find({ ticket: ticket._id })
      .sort({ createdAt: 1 })
      .populate('actor', 'name role');
    res.json({ ticket, activity });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
const ALLOWED_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: [],
};

const updateTicketStatus = async (req, res) => {
  try {
    const { status, resolutionNotes } = req.body;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!ALLOWED_TRANSITIONS[ticket.status].includes(status)) {
      return res.status(400).json({

        message: `Cannot change status from ${ticket.status} to ${status}`,
      });
    }

    const notes = (resolutionNotes || '').trim();
    if (status === 'resolved' && !notes) {
      return res.status(400).json({ message: 'Resolution notes are required to resolve a ticket' });
    }

    const fromStatus = ticket.status;
    ticket.status = status;
    if (status === 'in_progress') ticket.assignedTo = req.user.id;
    if (status === 'resolved') ticket.resolutionNotes = notes;
    await ticket.save();

    await TicketActivity.create({

      ticket: ticket._id,
      actor: req.user.id,
      action: 'status_changed',
      fromStatus,
      toStatus: status,
      note: status === 'resolved' ? notes : '',
    });

    res.json(ticket);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createTicket, getTickets, getTicketById, updateTicketStatus };