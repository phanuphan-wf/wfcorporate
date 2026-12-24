import React, { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";
import { dataContext } from "../addNewProduct";

export default forwardRef(function ProductInput(props, ref) {
  const { cusIDC, uploadC, productC, savingProductC, savedProductC } = useContext(dataContext);
  const [upload, setUpload] = uploadC;
  const [cusID, setCusID] = cusIDC;

  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { BlobServiceClient } = require("@azure/storage-blob");

  const initProduct = {
    CustomerID: 0,
    Name: "",
    Detail: "",
    Brand: "",
    Picture: "",
  };

  const [product, setProduct] = productC;
  const [saving, setSaving] = savingProductC;
  const [, setSavedProduct] = savedProductC;
  const savingRef = useRef(false);
  const pictureInput = useRef(null);
  const [error, setError] = useState("");

  const clearData = () => {
    setError("");
    setProduct(initProduct);
    setPicture({});
    if (pictureInput.current) pictureInput.current.value = "";
  };

  const addSignname = async () => {
    if (props.wizard && !String(product.Name ?? "").trim()) {
      setError("Product name is required.");
      return false;
    }
    if (picture.file != undefined) {
      if (picture.type != ".jpg" && picture.type != ".png") {
        alert('Please upload product file "jpg" or "png" format only');
        return false;
      }
      if (picture.size > 530000) {
        alert("Please upload file size not exceed 500KB");
        return false;
      }
    }
    const customerId = Number(cusID);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      setError("Customer is not ready. Please select a customer before saving.");
      return false;
    }
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setError("");
    setSavedProduct(null);
    const data = { ...product, Name: props.wizard ? product.Name.trim() : product.Name, CustomerID: customerId,
      Picture: picture.file ? picture.p_name + picture.type : (product.Picture || "0") };
    try {
      const config = { headers: { Authorization: "Bearer " + bearer } };
      const response = product.ProductID
        ? await Axios.put(url + "/editProduct", data, config)
        : await Axios.post(url + "/addProduct", data, config);
      if (!(response.status >= 200 && response.status < 300)) throw new Error("Unexpected save response");
      // Refresh only after the API acknowledges the save. The list verifies the returned record.
      setSavedProduct({ customerId, id: response.data?.productID || product.ProductID || null, name: String(data.Name || "").trim() });
      clearData();
      setUpload(prev => !prev);
      if (picture.file) {
        try {
          await uploadPic(picture.file, data.Picture, "solution-product");
          if (product.ProductID && product.Picture && product.Picture !== "0" && product.Picture !== data.Picture) {
            await deletePic(product.Picture, "solution-product");
          }
        } catch {
          setError("Product was saved, but its picture could not be uploaded. Please edit the picture instead of adding the product again.");
          return false;
        }
      }
      return true;
    } catch (err) {
      const status = err.response?.status;
      setError(status === 403 ? "You do not have permission to edit this customer's products." : `Unable to save product${status ? ` (HTTP ${status})` : ""}.`);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  async function uploadPic(pic, name, folder) {
    const containerName = folder;

    let key = process.env.REACT_APP_sol_product;

    const blobService = new BlobServiceClient(
      `https://worldfair.blob.core.windows.net/?${key}`
    );

    const containerClient = blobService.getContainerClient(containerName);
    const blobClient = containerClient.getBlockBlobClient(name);
    const options = { blobHTTPHeaders: { blobContentType: pic.type } };
    await blobClient.uploadData(pic, options);
  }

  async function deletePic(name, folder) {
    const containerName = folder;

    let key = process.env.REACT_APP_sol_product;

    const blobService = new BlobServiceClient(
      `https://worldfair.blob.core.windows.net/?${key}`
    );

    const containerClient = blobService.getContainerClient(containerName);
    const blobClient = containerClient.getBlockBlobClient(name);
    await blobClient.delete();
  }

  const [picture, setPicture] = useState({});

  const pending = !!product.ProductID || [product.Name, product.Brand, product.Detail].some(value => String(value ?? "").trim()) || !!picture.file;
  const valid = !pending || !!String(product.Name ?? "").trim();
  useEffect(() => {
    props.onPendingChange?.({ pending, valid });
  }, [pending, valid, props.onPendingChange]);
  useImperativeHandle(ref, () => ({ savePending: () => pending ? addSignname() : Promise.resolve(true) }));

  return (
    <fieldset disabled={saving} id="signName" className="mt-4 min-w-0">
      <div className=" flex justify-between max-md:flex-wrap items-start">
        <div id="sign-input" className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="name">Product Name{props.wizard ? " *" : ""} :</label>
            <input
              id="name"
              required={props.wizard}
              onChange={(e) => setProduct({ ...product, Name: e.target.value })}
              value={product.Name}
            />
          </div>
          <div className="flex items-start gap-2">
            <label htmlFor="detail">Detail :</label>
            <textarea
              id="detail"
              onChange={(e) =>
                setProduct({ ...product, Detail: e.target.value })
              }
              value={product.Detail}
              rows={3}
              className="border border-[#b3b3b3] rounded-md w-full max-w-[300px] focus:outline-none p-1 focus:shadow-[0px_0px_0px_3.2px_#ffffff,0px_0px_5px_4px_#ff0000] focus:border-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="brand">Brand :</label>
            <input
              id="brand"
              onChange={(e) =>
                setProduct({ ...product, Brand: e.target.value })
              }
              value={product.Brand}
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="productPix">Picture :</label>
            <input
              id="productPix"
              ref={pictureInput}
              type="file"
              className="text-sm border-[#b3b3b3]"
              onChange={(e) =>
                setPicture(e.target.files[0] ? {
                  ...picture,
                  name: e.target.files[0].name,
                  file: e.target.files[0],
                  p_name: Date.now() + cusID,
                  size: e.target.files[0].size,
                  type: e.target.files[0].name.substring(
                    e.target.files[0].name.lastIndexOf(".")
                  ),
                } : {})
              }
            />
          </div>
        </div>
        {picture.file != undefined ? (
          <div className="md:basis-1/3">
            <div>Product Picture</div>
            <div className="max-w-[188px] max-h-[250px] mt-2">
              <img
                src={URL.createObjectURL(picture.file)}
                alt="Picture"
                className="object-contain object-center w-full max-h-[250px]"
              />
            </div>
          </div>
        ) : product.Picture != "" ? (
          <div className="md:basis-1/3">
            <div>Product Picture</div>
            <div className="max-w-[188px] max-h-[250px] mt-2">
              <img
                src={
                  "https://worldfair.blob.core.windows.net/solution-product/" +
                  product.Picture
                }
                alt="Picture"
                className="object-contain object-center w-full max-h-[250px]"
              />
            </div>
          </div>
        ) : (
          ""
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}
      <div className="w-full flex justify-between mt-2">
        <button type="button" disabled={saving} className="btn-primary px-2" onClick={clearData}>
          Clear Data
        </button>
        <button
          className={`${props.wizard ? "border border-blue-300 text-blue-700 rounded-md hover:bg-blue-50 disabled:opacity-50 py-1" : "btn-green"} px-3 ${
            !props.wizard && product.ProductID
              ? "bg-yellow-500 border-yellow-500  hover:text-yellow-500 hover:border-yellow-500"
              : ""
          }`}
          type="button" disabled={saving || !cusID || (props.wizard && (!pending || !valid))}
          onClick={() => addSignname()}
        >
          {saving ? "Saving..." : product.ProductID ? (props.wizard ? "Save Changes" : "Edit Data") : (props.wizard ? "Save & Add Another" : "Submit")}
        </button>
      </div>
    </fieldset>
  );
});
