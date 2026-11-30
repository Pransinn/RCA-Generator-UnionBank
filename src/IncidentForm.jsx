import React from 'react';
import { useForm } from 'react-hook-form';

export default function IncidentForm({ onSubmitData }) {
  const { register, handleSubmit } = useForm();

  return (
    <form
      onSubmit={handleSubmit(onSubmitData)}
      className="flex flex-col gap-4 max-w-2xl w-full mx-auto p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-xl"
    >
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-xl font-bold text-slate-800">Incident Data Entry</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter the incident details to generate a structured RCA draft.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="problemStatement" className="font-semibold text-sm text-slate-700">
          Problem Statement *
        </label>
        <textarea
          id="problemStatement"
          {...register("problemStatement")}
          required
          rows={3}
          className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 text-sm text-slate-800"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex flex-col flex-1 gap-1.5">
          <label htmlFor="reportedTime" className="font-semibold text-sm text-slate-700">
            Reported Date/Time *
          </label>
          <input
            id="reportedTime"
            type="datetime-local"
            {...register("reportedTime")}
            required
            className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 text-sm text-slate-800"
          />
        </div>
        <div className="flex flex-col flex-1 gap-1.5">
          <label htmlFor="resolvedTime" className="font-semibold text-sm text-slate-700">
            Resolved Date/Time *
          </label>
          <input
            id="resolvedTime"
            type="datetime-local"
            {...register("resolvedTime")}
            required
            className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 text-sm text-slate-800"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="systemsAffected" className="font-semibold text-sm text-slate-700">
          Systems/Services Affected
        </label>
        <input
          id="systemsAffected"
          type="text"
          {...register("systemsAffected")}
          className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 text-sm text-slate-800"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="rootCauseRaw" className="font-semibold text-sm text-slate-700">
          Root Cause Analysis (Raw Details) *
        </label>
        <textarea
          id="rootCauseRaw"
          {...register("rootCauseRaw")}
          required
          className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 h-32 text-sm text-slate-800"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="actionPlans" className="font-semibold text-sm text-slate-700">
          Action Plans (Corrective & Preventive)
        </label>
        <textarea
          id="actionPlans"
          {...register("actionPlans")}
          className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 h-32 text-sm text-slate-800"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="preparedBy" className="font-semibold text-sm text-slate-700">
          Prepared By *
        </label>
        <input
          id="preparedBy"
          type="text"
          {...register("preparedBy")}
          required
          className="border border-slate-300 focus:border-blue-600 focus:outline-none rounded-lg p-2.5 text-sm text-slate-800"
        />
      </div>

      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 mt-2 rounded-lg transition-colors cursor-pointer"
      >
        Generate RCA Draft
      </button>
    </form>
  );
}