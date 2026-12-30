import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { PackageServices } from "./package.service";

const createPackage = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await PackageServices.createPackageIntoDB({ ...req.body, artistId: userId });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Package created successfully",
    data: result,
  });
});

const getPackagesByArtistId = catchAsync(async (req, res) => {
  const { artistId } = req.params;
  const result = await PackageServices.getPackagesByArtistIdFromDB(artistId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Packages retrieved successfully",
    data: result,
  });
});

const updatePackage = catchAsync(async (req, res) => {
  const { packageId } = req.params;
  const { userId, role } = (req as any).user;
  const result = await PackageServices.updatePackageInDB(
    packageId,
    req.body,
    role === "admin" ? undefined : userId,
  );

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Package updated successfully",
    data: result,
  });
});

export const PackageControllers = {
  createPackage,
  getPackagesByArtistId,
  updatePackage,
};
