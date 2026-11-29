import React, { useEffect, useState } from 'react';
import { networkService } from '../../api/services';
import { NetworkGraphData, GraphNode, GraphEdge } from '../../types';
import { InteractiveNetworkGraph } from '../../components/network/InteractiveNetworkGraph';
import {
  Network,
  RefreshCw,
  Layers,
  ShieldAlert,
  HelpCircle,
  TrendingUp,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

export const NetworkAnalysisPage: React.FC = () => {
  const [graphData, setGraphData] = useState<NetworkGraphData>({
    nodes: [],
    edges: [],
    total_nodes: 0,
    total_edges: 0,
    detected_patterns: [],
    summary_metrics: {},
  });
  const [patterns, setPatterns] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [nodeLimit, setNodeLimit] = useState<number>(450);

  const fetchNetworkData = async () => {
    setLoading(true);
    try {
      const [gData, pData] = await Promise.all([
        networkService.getGlobalGraph(nodeLimit),
        networkService.getPatterns(),
      ]);
      setGraphData(gData);
      setPatterns(pData);
    } catch (err) {
      console.error('Error loading network graph:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNetworkData();
  }, [nodeLimit]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Network className="w-7 h-7 text-blue-400" />
            <span>Financial Network & Topology Graph</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Analyze complex multi-hop financial flows, discover laundering loops, fan-in/out clusters, and shell hubs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Node Limit:</span>
            <select
              value={nodeLimit}
              onChange={(e) => setNodeLimit(Number(e.target.value))}
              className="bg-transparent text-white font-mono font-bold focus:outline-none"
            >
              <option value={200} className="bg-slate-900">200</option>
              <option value={450} className="bg-slate-900">450</option>
              <option value={800} className="bg-slate-900">800</option>
            </select>
          </div>

          <button
            onClick={fetchNetworkData}
            title="Refresh Graph"
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Detected Topology Cards Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-3.5 rounded-xl border border-rose-900/60 bg-rose-950/20">
          <span className="text-[10px] font-bold uppercase text-rose-400 block">Circular Loops</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">
            {patterns?.circular_loops?.length || 0}
          </span>
          <span className="text-[10px] text-slate-400">A → B → C → A</span>
        </div>

        <div className="p-3.5 rounded-xl border border-amber-900/60 bg-amber-950/20">
          <span className="text-[10px] font-bold uppercase text-amber-400 block">Fan-In Clusters</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">
            {patterns?.fan_in_clusters?.length || 0}
          </span>
          <span className="text-[10px] text-slate-400">Fund aggregation</span>
        </div>

        <div className="p-3.5 rounded-xl border border-blue-900/60 bg-blue-950/20">
          <span className="text-[10px] font-bold uppercase text-blue-400 block">Fan-Out Clusters</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">
            {patterns?.fan_out_clusters?.length || 0}
          </span>
          <span className="text-[10px] text-slate-400">Fund dispersion</span>
        </div>

        <div className="p-3.5 rounded-xl border border-indigo-900/60 bg-indigo-950/20">
          <span className="text-[10px] font-bold uppercase text-indigo-400 block">Layering Chains</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">
            {patterns?.layering_chains?.length || 0}
          </span>
          <span className="text-[10px] text-slate-400">Deep pass-through</span>
        </div>

        <div className="p-3.5 rounded-xl border border-purple-900/60 bg-purple-950/20">
          <span className="text-[10px] font-bold uppercase text-purple-400 block">Shell / Hubs</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">
            {patterns?.shell_hub_accounts?.length || 0}
          </span>
          <span className="text-[10px] text-slate-400">High Centrality</span>
        </div>
      </div>

      {/* Main Interactive Graph View */}
      <InteractiveNetworkGraph data={graphData} height={680} />

      {/* Detected Patterns Dossier List */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-400" />
          <span>Topological Laundering Signatures Detected ({graphData.detected_patterns?.length || 0})</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {graphData.detected_patterns && graphData.detected_patterns.length > 0 ? (
            graphData.detected_patterns.slice(0, 8).map((pat, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-bold text-white">{pat.pattern_type}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-950/80 text-rose-400 border border-rose-800">
                      {pat.severity || 'High'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{pat.description}</p>
                  {pat.cycle_path && (
                    <p className="text-[11px] font-mono text-blue-400 mt-2 bg-slate-900 p-1.5 rounded border border-slate-800">
                      {pat.cycle_path}
                    </p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 col-span-2">No active anomaly clusters matching filters.</p>
          )}
        </div>
      </div>
    </div>
  );
};
