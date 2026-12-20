const Project = require('../models/Project');
const Bug = require('../models/Bug');
const Comment = require('../models/Comment');

const createProject = async (req, res) => {
  const { name, description, members, status } = req.body;
  const project = await Project.create({
    name,
    description,
    owner: req.user._id,
    members: members || [req.user._id],
    status: status || 'active',
  });
  res.status(201).json(project);
};

const getProjects = async (req, res) => {
  const filter =
    req.user.role?.toLowerCase() === 'admin'
      ? {}
      : { $or: [{ owner: req.user._id }, { members: req.user._id }] };
  const projects = await Project.find(filter)
    .populate('owner', 'name email role')
    .populate('members', 'name email role')
    .sort({ createdAt: -1 });
  res.json(projects);
};

const getProjectById = async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('owner', 'name email role')
    .populate('members', 'name email role');
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  const isMember =
    project.owner?._id?.equals(req.user._id) ||
    project.members.some((m) => m._id.equals(req.user._id));
  if (req.user.role?.toLowerCase() !== 'admin' && !isMember) {
    return res.status(403).json({ message: 'Access denied' });
  }
  res.json(project);
};

const updateProject = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  if (req.user.role?.toLowerCase() !== 'admin' && !project.owner?.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only project owner or admin can update' });
  }
  const { name, description, members, status } = req.body;
  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (members !== undefined) project.members = members;
  if (status !== undefined) project.status = status;
  await project.save();
  res.json(project);
};

const deleteProject = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  if (req.user.role?.toLowerCase() !== 'admin' && !project.owner?.equals(req.user._id)) {
    return res.status(403).json({ message: 'Only project owner or admin can delete' });
  }
  const bugs = await Bug.find({ project: project._id }).select('_id');
  const bugIds = bugs.map((b) => b._id);
  await Comment.deleteMany({ bug: { $in: bugIds } });
  await Bug.deleteMany({ project: project._id });
  await project.deleteOne();
  res.json({ message: 'Project and related bugs/comments deleted' });
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
};