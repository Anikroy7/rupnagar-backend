import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { User } from "../user/user.model";
import { UserRole } from "../user/user.enums";
import { Package } from "./package.model";
import { TPackage } from "./package.interface";

const createPackageIntoDB = async (payload: TPackage) => {
  const user = await User.findById(payload.artistId);

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
  }

  if (user.role !== UserRole.ARTIST) {
    throw new AppError(httpStatus.BAD_REQUEST, "Only artist accounts can add packages");
  }

  const existingPackage = await Package.findOne({
    artistId: payload.artistId,
    type: payload.type,
  });

  if (existingPackage) {
    throw new AppError(httpStatus.CONFLICT, "Package already exists for this artist type");
  }

  const packageDoc = await Package.create(payload);

  if (!packageDoc) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to create package");
  }

  return packageDoc;
};

const getPackagesByArtistIdFromDB = async (artistId: string) => {
  const packages = await Package.find({ artistId }).select("-createdAt -updatedAt -__v");

  return packages;
};

const updatePackageInDB = async (
  packageId: string,
  payload: Partial<TPackage>,
  artistId?: string,
) => {
  const packageDoc = await Package.findById(packageId);

  if (!packageDoc) {
    throw new AppError(httpStatus.NOT_FOUND, "Package not found");
  }

  if (artistId && packageDoc.artistId.toString() !== artistId) {
    throw new AppError(httpStatus.FORBIDDEN, "You are not allowed to update this package");
  }

  const updatedPackage = await Package.findByIdAndUpdate(
    packageId,
    Object.fromEntries(
      Object.entries({
        type: payload.type,
        name: payload.name,
        services: payload.services,
        duration: payload.duration,
        price: payload.price,
      }).filter(([, v]) => v !== undefined),
    ),
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedPackage) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to update package");
  }

  return updatedPackage;
};

export const PackageServices = {
  createPackageIntoDB,
  getPackagesByArtistIdFromDB,
  updatePackageInDB,
};
