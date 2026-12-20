const Bug = require('../models/Bug');
const Project = require('../models/Project');
const Comment = require('../models/Comment');

const canAccessProject = (project, user) => {
  if (user.role?.toLowerCase() === 'admin') return true;
  if (!project) return false;
  const ownerId = project.owner?._id || project.owner;
  if (ownerId && ownerId.equals(user._id)) return true;
  return (project.members || []).some((m) => {
    const memberId = m._id ? m._id : m;
    return memberId.equals(user._id);
  });
};

const createBug = async (req, res) => {
  const { title, description, project: projectId, priority } = req.body;
  const project = await Project.findById(projectId);
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  if (!canAccessProject(project, req.user)) {
    return res.status(403).json({ message: 'Access denied to this project' });
  }

  const bug = await Bug.create({
    title,
    description,
    project: projectId,
    reporter: req.user._id,
    assignee: null,
    priority: priority || 'medium',
    status: 'open',
  });

  const populated = await bug.populate([
    { path: 'project', select: 'name status' },
    { path: 'reporter', select: 'name email role' },
    { path: 'assignee', select: 'name email role' },
  ]);
  res.status(201).json(populated);
};

const getBugs = async (req, res) => {
  const { project, status, priority, assignee, search } = req.query;
  const filter = {};

  if (project) filter.project = project;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assignee = assignee;
  if (search && search.trim()) {
    const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: safeRegex }, { description: safeRegex }];
  }

  if (req.user.role !== 'admin') {
    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select('_id');
    const allowedIds = accessibleProjects.map((p) => p._id);
    if (filter.project) {
      const requested = String(filter.project);
      if (!allowedIds.some((id) => String(id) === requested)) {
        return res.json([]);
      }
    } else {
      filter.project = { $in: allowedIds };
    }
  }

  const bugs = await Bug.find(filter)
    .populate({
      path: 'project',
      select: 'name status members',
      populate: { path: 'members', select: 'name email role' },
    })
    .populate('reporter', 'name email role')
    .populate('assignee', 'name email role')
    .sort({ createdAt: -1 });
  res.json(bugs);
};

const getBugById = async (req, res) => {
  const bug = await Bug.findById(req.params.id)
    .populate('project', 'name status owner members')
    .populate('reporter', 'name email role')
    .populate('assignee', 'name email role');
  if (!bug) {
    return res.status(404).json({ message: 'Bug not found' });
  }
  if (!canAccessProject(bug.project, req.user)) {
    return res.status(403).json({ message: 'Access denied' });
  }
  res.json(bug);
};

const updateBug = async (req, res) => {
  const bug = await Bug.findById(req.params.id).populate('project', 'owner members');
  if (!bug) {
    return res.status(404).json({ message: 'Bug not found' });
  }
  if (!canAccessProject(bug.project, req.user)) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const { title, description, assignee, priority, status } = req.body;
  const role = req.user.role?.toLowerCase();
  const isAdmin = role === 'admin';
  const isAssignedDeveloper = role === 'developer' &&
    bug.assignee?.equals(req.user._id);
  const isReporter = role === 'reporter' &&
    bug.reporter.equals(req.user._id);

  if (assignee !== undefined && !isAdmin) {
    return res.status(403).json({ message: 'Only admins can assign bugs' });
  }
  if (status !== undefined && !isAdmin && !isAssignedDeveloper) {
    return res.status(403).json({ message: 'Only the assigned developer or an admin can change status' });
  }
  if (!isAdmin && !isAssignedDeveloper && !isReporter) {
    return res.status(403).json({ message: 'Not allowed to update this bug' });
  }
  if (isAssignedDeveloper && (title !== undefined || description !== undefined ||
      assignee !== undefined || priority !== undefined)) {
    return res.status(403).json({ message: 'Assigned developers can only change bug status' });
  }
  if (isReporter && (assignee !== undefined || status !== undefined)) {
    return res.status(403).json({ message: 'Reporters cannot assign bugs or change status' });
  }
  if (title !== undefined) bug.title = title;
  if (description !== undefined) bug.description = description;
  if (assignee !== undefined) bug.assignee = assignee;
  if (priority !== undefined) bug.priority = priority;
  if (status !== undefined) bug.status = status;

  await bug.save();
  const populated = await bug.populate([
    { path: 'project', select: 'name status' },
    { path: 'reporter', select: 'name email role' },
    { path: 'assignee', select: 'name email role' },
  ]);
  res.json(populated);
};

const deleteBug = async (req, res) => {
  const bug = await Bug.findById(req.params.id).populate('project', 'owner members');
  if (!bug) {
    return res.status(404).json({ message: 'Bug not found' });
  }
  const isOwner = bug.project?.owner?.equals(req.user._id);
  const isReporter = bug.reporter.equals(req.user._id);
  if (req.user.role?.toLowerCase() !== 'admin' && !isOwner && !isReporter) {
    return res.status(403).json({ message: 'Access denied' });
  }

  await Comment.deleteMany({ bug: bug._id });
  await bug.deleteOne();
  res.json({ message: 'Bug and related comments deleted' });
};

module.exports = {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug,
};