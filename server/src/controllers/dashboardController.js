const Project = require('../models/Project');
const Bug = require('../models/Bug');

const getDashboardSummary = async (req, res) => {
  const projectFilter =
    req.user.role?.toLowerCase() === 'admin'
      ? {}
      : { $or: [{ owner: req.user._id }, { members: req.user._id }] };

  const projects = await Project.find(projectFilter).select('_id status');
  const projectIds = projects.map((p) => p._id);

  const bugFilter =
    req.user.role?.toLowerCase() === 'admin' ? {} : { project: { $in: projectIds } };

  const bugs = await Bug.find(bugFilter).select('status priority');

  const summary = {
    projects: {
      total: projects.length,
      active: projects.filter((p) => p.status === 'active').length,
      completed: projects.filter((p) => p.status === 'completed').length,
      archived: projects.filter((p) => p.status === 'archived').length,
    },
    bugs: {
      total: bugs.length,
      open: bugs.filter((b) => b.status === 'open').length,
      inProgress: bugs.filter((b) => b.status === 'in-progress').length,
      resolved: bugs.filter((b) => b.status === 'resolved').length,
      closed: bugs.filter((b) => b.status === 'closed').length,
      critical: bugs.filter((b) => b.priority === 'critical').length,
    },
  };

  res.json(summary);
};

module.exports = { getDashboardSummary };