import React, { useEffect, useState } from 'react';
import { adminService } from '../../api/services';
import { DetectionRule, AlertSeverity } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { Modal } from '../../components/common/Modal';
import {
  Sliders,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
} from 'lucide-react';

export const AdminRulesPage: React.FC = () => {
  const [rules, setRules] = useState<DetectionRule[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Edit / Create Modal
  const [ruleModalOpen, setRuleModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [selectedRuleId, setSelectedRuleId] = useState<number | null>(null);

  // Form fields
  const [ruleCode, setRuleCode] = useState<string>('');
  const [ruleName, setRuleName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('Threshold');
  const [severity, setSeverity] = useState<AlertSeverity>('High');
  const [weight, setWeight] = useState<number>(25.0);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [parametersJson, setParametersJson] = useState<string>('{}');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const data = await adminService.getRules();
      setRules(data);
    } catch (err) {
      console.error('Error loading rules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setSelectedRuleId(null);
    setRuleCode(`RULE_CUSTOM_${Math.floor(Math.random() * 1000)}`);
    setRuleName('');
    setDescription('');
    setCategory('Threshold');
    setSeverity('High');
    setWeight(25.0);
    setIsActive(true);
    setParametersJson('{\n  "threshold": 10000\n}');
    setRuleModalOpen(true);
  };

  const handleOpenEdit = (rule: DetectionRule) => {
    setIsEditing(true);
    setSelectedRuleId(rule.id);
    setRuleCode(rule.rule_code);
    setRuleName(rule.name);
    setDescription(rule.description);
    setCategory(rule.category);
    setSeverity(rule.severity);
    setWeight(rule.weight);
    setIsActive(rule.is_active);
    setParametersJson(JSON.stringify(rule.parameters || {}, null, 2));
    setRuleModalOpen(true);
  };

  const handleToggleActive = async (rule: DetectionRule) => {
    try {
      await adminService.updateRule(rule.id, { is_active: !rule.is_active });
      fetchRules();
    } catch (err) {
      console.error('Error toggling rule:', err);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let parsedParams = {};
      try {
        parsedParams = JSON.parse(parametersJson);
      } catch {
        parsedParams = {};
      }

      if (isEditing && selectedRuleId) {
        await adminService.updateRule(selectedRuleId, {
          name: ruleName,
          description,
          category,
          severity,
          weight,
          is_active: isActive,
          parameters: parsedParams,
        });
      } else {
        await adminService.createRule({
          rule_code: ruleCode,
          name: ruleName,
          description,
          category,
          severity,
          weight,
          is_active: isActive,
          parameters: parsedParams,
        });
      }
      setRuleModalOpen(false);
      fetchRules();
    } catch (err) {
      console.error('Error saving rule:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Sliders className="w-7 h-7 text-blue-400" />
            <span>AML Detection Heuristics & Rules Engine</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure surveillance rules, thresholds, severity tiers, and scoring weights in real-time.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-600/30 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Rule</span>
        </button>
      </div>

      {/* Rules Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Rule Code</th>
                <th className="py-3.5 px-4 font-semibold">Rule Name</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Severity</th>
                <th className="py-3.5 px-4 font-semibold">Weight Impact</th>
                <th className="py-3.5 px-4 font-semibold">State</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{rule.rule_code}</td>
                  <td className="py-3.5 px-4 font-semibold text-white">
                    <div>
                      <span>{rule.name}</span>
                      <p className="text-[11px] text-slate-400 font-normal mt-0.5 line-clamp-1">
                        {rule.description}
                      </p>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {rule.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <RiskBadge level={rule.severity} size="sm" showIcon={false} />
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                    +{rule.weight} pts
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      onClick={() => handleToggleActive(rule)}
                      className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all ${
                        rule.is_active
                          ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {rule.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleOpenEdit(rule)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                      title="Edit Rule"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rule Edit / Create Modal */}
      <Modal
        isOpen={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={isEditing ? 'Configure Detection Rule' : 'Create Custom Detection Rule'}
      >
        <form onSubmit={handleSaveRule} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Rule Code Identifier</label>
            <input
              type="text"
              disabled={isEditing}
              required
              value={ruleCode}
              onChange={(e) => setRuleCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Rule Display Name</label>
            <input
              type="text"
              required
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Description & Rationale</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Threshold">Threshold</option>
                <option value="Structuring">Structuring</option>
                <option value="Velocity">Velocity</option>
                <option value="Geography">Geography</option>
                <option value="Behavioral">Behavioral</option>
                <option value="Product">Product</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Weight Score</label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded-xl p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">
              Parameters Configuration (JSON)
            </label>
            <textarea
              rows={3}
              value={parametersJson}
              onChange={(e) => setParametersJson(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-blue-300 font-mono rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="ruleActiveCheckbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="ruleActiveCheckbox" className="text-xs text-slate-300 font-medium">
              Enable Rule for Real-Time Surveillance Evaluation
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setRuleModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Saving...' : 'Save Detection Rule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
