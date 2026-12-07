import { safeTasksArray } from "./helpers";
import { sanitizeLengthWorksheet } from "@/lib/math/length/worksheet";
import { sanitizePercentageWorksheet } from "@/lib/math/percentage/worksheet";
import { sanitizeEquationWorksheet } from "@/lib/math/equations/worksheet";
import { sanitizeAlgebraWorksheet } from "@/lib/math/algebra/worksheet";
import { sanitizePowersWorksheet } from "@/lib/math/powers/worksheet";
import { sanitizeFactorizationWorksheet } from "@/lib/math/factorization/worksheet";
import { sanitizePlaceValueWorksheet } from "@/lib/math/place-value/worksheet";
import { sanitizeWordProblemsWorksheet } from "@/lib/math/word-problems/worksheet";
import { sanitizeVolumeWorksheet } from "@/lib/math/volume/worksheet";
import { sanitizePythagorasWorksheet } from "@/lib/math/pythagoras/worksheet";
import { sanitizeSequencesWorksheet } from "@/lib/math/sequences/worksheet";
import { sanitizeOrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import { sanitizeFunctionsWorksheet } from "@/lib/math/functions/worksheet";
import { sanitizeAnglesWorksheet } from "@/lib/math/angles/worksheet";
import { sanitizeProbabilityWorksheet } from "@/lib/math/probability/worksheet";
import { sanitizeScaleWorksheet } from "@/lib/math/scale/worksheet";
import { sanitizeCoordinatesWorksheet } from "@/lib/math/coordinates/worksheet";
import { sanitizeStatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import { sanitizeClockWorksheet } from "@/lib/math/clock/worksheet";
import { sanitizeNumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import { sanitizeComparisonWorksheet } from "@/lib/math/comparison/worksheet";

import {
    isArithmeticWorksheet,
    isFractionWorksheet,
    isMathWorksheet,
} from "./worksheetTypeGuards";

import type {
    AssignmentDoc,
    Lesson,
} from "./types";

import type { FractionWorksheet } from "@/lib/math/fractions/types";
import type { ArithmeticWorksheet } from "@/lib/math/arithmetic/types";

export function getAssignmentDerivedState(
    lesson: Lesson | null,
    assignment: AssignmentDoc | null
) {
    const tasksOriginal = safeTasksArray(lesson?.tasks)
        .slice()
        .sort((a, b) => (a?.order ?? 999) - (b?.order ?? 999));

    const isReadingTest =
        String(lesson?.lessonType ?? "").trim().toLowerCase() ===
        "reading_test" ||
        tasksOriginal.some((task) => {
            const type = String(task?.type ?? "")
                .trim()
                .toLowerCase();

            return (
                type === "word_choice" ||
                type === "sentence_placement" ||
                type === "best_summary"
            );
        });

    const geometryWorksheet = isMathWorksheet(
        lesson?.mathWorksheet
    )
        ? lesson.mathWorksheet
        : null;

    const fractionWorksheet = (() => {
        if (isFractionWorksheet(lesson?.fractionWorksheet)) {
            return lesson.fractionWorksheet;
        }

        const mathType = String(
            lesson?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const contentType = String(
            lesson?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        if (
            (mathType === "fractions" ||
                contentType === "fraction_worksheet") &&
            isFractionWorksheet(lesson?.mathWorksheet)
        ) {
            return lesson.mathWorksheet as FractionWorksheet;
        }

        return null;
    })();

    const arithmeticWorksheet = (() => {
        if (isArithmeticWorksheet(lesson?.arithmeticWorksheet)) {
            return lesson.arithmeticWorksheet;
        }

        const mathType = String(
            lesson?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const contentType = String(
            lesson?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        if (
            (mathType === "arithmetic" ||
                contentType === "arithmetic_worksheet") &&
            isArithmeticWorksheet(lesson?.mathWorksheet)
        ) {
            return lesson.mathWorksheet as ArithmeticWorksheet;
        }

        return null;
    })();

    const isGeometryAssignment = (() => {
        const lessonType = String(
            lesson?.lessonType ?? ""
        )
            .trim()
            .toLowerCase();

        const taskType = String(
            lesson?.taskType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentLessonType = String(
            assignment?.lessonType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentTaskType = String(
            assignment?.taskType ?? ""
        )
            .trim()
            .toLowerCase();

        return (
            lessonType === "math_geometry" ||
            taskType === "math_geometry" ||
            assignmentLessonType === "math_geometry" ||
            assignmentTaskType === "math_geometry" ||
            !!geometryWorksheet
        );
    })();

    const isFractionAssignment = (() => {
        const mathType = String(
            lesson?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const contentType = String(
            lesson?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentMathType = String(
            assignment?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentContentType = String(
            assignment?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        return (
            mathType === "fractions" ||
            contentType === "fraction_worksheet" ||
            assignmentMathType === "fractions" ||
            assignmentContentType === "fraction_worksheet" ||
            !!fractionWorksheet
        );
    })();

    const isArithmeticAssignment = (() => {
        const mathType = String(
            lesson?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const contentType = String(
            lesson?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentMathType = String(
            assignment?.mathType ?? ""
        )
            .trim()
            .toLowerCase();

        const assignmentContentType = String(
            assignment?.contentType ?? ""
        )
            .trim()
            .toLowerCase();

        return (
            mathType === "arithmetic" ||
            contentType === "arithmetic_worksheet" ||
            assignmentMathType === "arithmetic" ||
            assignmentContentType === "arithmetic_worksheet" ||
            !!arithmeticWorksheet
        );
    })();

    const lengthWorksheet = sanitizeLengthWorksheet(lesson?.measurementWorksheet) ?? sanitizeLengthWorksheet(lesson?.lengthWorksheet) ?? sanitizeLengthWorksheet(lesson?.mathWorksheet);
    const equationWorksheet = sanitizeEquationWorksheet(lesson?.mathWorksheet);
    const percentageWorksheet = sanitizePercentageWorksheet(lesson?.mathWorksheet);
    const isEquationAssignment = !!equationWorksheet || [lesson?.contentType, assignment?.contentType].includes("equations_worksheet");
    const isPercentageAssignment = !!percentageWorksheet || [lesson?.contentType, assignment?.contentType].includes("percentage_worksheet");
    const algebraWorksheet = sanitizeAlgebraWorksheet(lesson?.mathWorksheet);
    const powersWorksheet = sanitizePowersWorksheet(lesson?.mathWorksheet);
    const factorizationWorksheet = sanitizeFactorizationWorksheet(lesson?.mathWorksheet);
    const placeValueWorksheet = sanitizePlaceValueWorksheet(lesson?.mathWorksheet);
    const wordProblemsWorksheet = sanitizeWordProblemsWorksheet(lesson?.mathWorksheet);
    const volumeWorksheet = sanitizeVolumeWorksheet(lesson?.mathWorksheet);
    const pythagorasWorksheet = sanitizePythagorasWorksheet(lesson?.mathWorksheet);
    const sequencesWorksheet = sanitizeSequencesWorksheet(lesson?.mathWorksheet);
    const orderOperationsWorksheet = sanitizeOrderOperationsWorksheet(lesson?.mathWorksheet);
    const functionsWorksheet = sanitizeFunctionsWorksheet(lesson?.mathWorksheet);
    const anglesWorksheet = sanitizeAnglesWorksheet(lesson?.mathWorksheet);
    const probabilityWorksheet = sanitizeProbabilityWorksheet(lesson?.mathWorksheet);
    const scaleWorksheet = sanitizeScaleWorksheet(lesson?.mathWorksheet);
    const coordinatesWorksheet = sanitizeCoordinatesWorksheet(lesson?.mathWorksheet);
    const isAlgebraAssignment = !!algebraWorksheet || [lesson?.contentType, assignment?.contentType].includes("algebra_worksheet");
    const isPowersAssignment = !!powersWorksheet || [lesson?.contentType, assignment?.contentType].includes("powers_worksheet");
    const isFactorizationAssignment = !!factorizationWorksheet || [lesson?.contentType, assignment?.contentType].includes("factorization_worksheet");
    const isPlaceValueAssignment = !!placeValueWorksheet || [lesson?.contentType, assignment?.contentType].includes("place_value_worksheet");
    const isWordProblemsAssignment = !!wordProblemsWorksheet || [lesson?.contentType, assignment?.contentType].includes("word_problems_worksheet");
    const isVolumeAssignment = !!volumeWorksheet || [lesson?.contentType, assignment?.contentType].includes("volume_worksheet");
    const isPythagorasAssignment = !!pythagorasWorksheet || [lesson?.contentType, assignment?.contentType].includes("pythagoras_worksheet");
    const isSequencesAssignment = !!sequencesWorksheet || [lesson?.contentType, assignment?.contentType].includes("sequences_worksheet");
    const isOrderOperationsAssignment = !!orderOperationsWorksheet || [lesson?.contentType, assignment?.contentType].includes("order_operations_worksheet");
    const isFunctionsAssignment = !!functionsWorksheet || [lesson?.contentType, assignment?.contentType].includes("functions_worksheet");
    const isAnglesAssignment = !!anglesWorksheet || [lesson?.contentType, assignment?.contentType].includes("angles_worksheet");
    const isProbabilityAssignment = !!probabilityWorksheet || [lesson?.contentType, assignment?.contentType].includes("probability_worksheet");
    const isScaleAssignment = !!scaleWorksheet || [lesson?.contentType, assignment?.contentType].includes("scale_worksheet");
    const isCoordinatesAssignment = !!coordinatesWorksheet || [lesson?.contentType, assignment?.contentType].includes("coordinates_worksheet");
    const statisticsWorksheet = sanitizeStatisticsWorksheet(lesson?.mathWorksheet);
    const isStatisticsAssignment = !!statisticsWorksheet || [lesson?.contentType, assignment?.contentType].includes("statistics_worksheet");
    const clockWorksheet = sanitizeClockWorksheet(lesson?.mathWorksheet);
    const isClockAssignment = !!clockWorksheet || [lesson?.contentType, assignment?.contentType].includes("clock_worksheet");
    const numberLineWorksheet = sanitizeNumberLineWorksheet(lesson?.mathWorksheet);
    const isNumberLineAssignment = !!numberLineWorksheet || [lesson?.contentType, assignment?.contentType].includes("number_line_worksheet");
    const comparisonWorksheet = sanitizeComparisonWorksheet(lesson?.mathWorksheet);
    const isComparisonAssignment = !!comparisonWorksheet || [lesson?.contentType, assignment?.contentType].includes("comparison_worksheet");
    const isLengthAssignment = !!lengthWorksheet || [lesson?.contentType, assignment?.contentType].some(type => type === "length_worksheet" || type === "measurement_worksheet");
    return {
        algebraWorksheet,
        powersWorksheet,
        factorizationWorksheet,
        placeValueWorksheet,
        wordProblemsWorksheet,
        volumeWorksheet,
        pythagorasWorksheet,
        sequencesWorksheet,
        orderOperationsWorksheet,
        functionsWorksheet,

        anglesWorksheet,
        probabilityWorksheet,
        scaleWorksheet,
        coordinatesWorksheet,
        isAlgebraAssignment,
        isPowersAssignment,
        isFactorizationAssignment,
        isPlaceValueAssignment,
        isWordProblemsAssignment,
        isVolumeAssignment,
        isPythagorasAssignment,
        isSequencesAssignment,
        isOrderOperationsAssignment,
        isFunctionsAssignment,
        isAnglesAssignment,
        isProbabilityAssignment,
        isScaleAssignment,
        isCoordinatesAssignment,
        statisticsWorksheet,
        isStatisticsAssignment,
        clockWorksheet,
        isClockAssignment,
        numberLineWorksheet,
        isNumberLineAssignment,
        equationWorksheet,
        percentageWorksheet,
        isEquationAssignment,
        isPercentageAssignment,
        comparisonWorksheet,
        isComparisonAssignment,
        lengthWorksheet,
        isLengthAssignment,
        tasksOriginal,
        isReadingTest,
        geometryWorksheet,
        fractionWorksheet,
        arithmeticWorksheet,
        isGeometryAssignment,
        isFractionAssignment,
        isArithmeticAssignment,
    };
}
